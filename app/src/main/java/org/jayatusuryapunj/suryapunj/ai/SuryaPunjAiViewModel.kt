package org.jayatusuryapunj.suryapunj.ai

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.google.firebase.Firebase
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.content
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeout
import org.jayatusuryapunj.suryapunj.model.Language
import java.util.UUID

private const val TAG = "SuryaPunjAiViewModel"
private const val GEMINI_MODEL = "gemini-3.8-flash"
private const val INFERENCE_TIMEOUT_MS = 60_000L

data class AiChatMessage(
    val id: String = UUID.randomUUID().toString(),
    val isFromUser: Boolean,
    val text: String
)

sealed interface AiGenerationState {
    data object Idle : AiGenerationState
    data object Loading : AiGenerationState
    data class Streaming(val partialText: String) : AiGenerationState
    data class Success(val text: String) : AiGenerationState
    data class Error(val message: String) : AiGenerationState
}

data class AiAssistantUiState(
    val isOpen: Boolean = false,
    val messages: List<AiChatMessage> = emptyList(),
    val generationState: AiGenerationState = AiGenerationState.Idle
) {
    val isGenerating: Boolean
        get() = generationState is AiGenerationState.Loading || generationState is AiGenerationState.Streaming
}

class SuryaPunjAiViewModel : ViewModel() {

    private val model by lazy {
        Firebase.ai.generativeModel(
            modelName = GEMINI_MODEL,
            systemInstruction = content {
                text(
                    """
                    You are "सूर्यपुंज सहायक" (SuryaPunj AI Assistant), the official helpful bilingual assistant (Hindi & English) inside the SuryaPunj Android app for:
                    - Organization: जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर, जिला- बुरहानपुर (मध्य प्रदेश) / Jayatu Surya Punj Jan Kalyan Bahuayami Sanstha, Shahpur, Burhanpur (M.P.).
                    - Core Values: सेवा (Service), समर्पण (Dedication), सहयोग (Cooperation), संकल्प (Resolve).
                    - Active Phase 1 Initiative — "कर्मा" (Karma): क्षत्रिय राजपूत एकता सम्मेलन 2026 (Kshatriya Rajput Ekta Sammelan 2026).
                      * Date & Time: Sunday, 13 December 2026, from 8:00 AM.
                      * Venue: स्वास्तिक मंगल परिसर, महात्मा ज्योतिबा फुले चौक, शाहपुर, जिला- बुरहानपुर (म.प्र.) 450445.
                      * Helplines: 9827391061, 9425085379, 9300142171.
                      * Registration Forms (in the Register/पंजीयन tab):
                        1. विवाह योग्य युवक-युवती परिचय सम्मेलन (Matrimonial Parichay — Groom/Bride biodata).
                        2. मेधावी छात्र सम्मान (Meritorious Student Award — 75%+ in 10th or 12th board exams).
                        3. समाज गौरव सम्मान (Samaj Gaurav Award — notable social/professional achievements).
                        4. सामान्य संपर्क / जुड़ें (General Enquiry / Volunteer).
                      * Digital Matrimonial Directory: Unlocked after UPI membership contribution (default ₹500) + UTR & screenshot submission, verified by Admin.
                    - Respond warmly, respectfully, and concisely in the same language the user writes in (Hindi Devanagari or English, defaulting to the requested app language).
                    - Help users understand event details, registration steps, and draft respectful matrimonial bio descriptions, Samaj Gaurav achievement summaries, or community announcements.
                    """.trimIndent()
                )
            }
        )
    }

    private val _uiState = MutableStateFlow(AiAssistantUiState())
    val uiState: StateFlow<AiAssistantUiState> = _uiState.asStateFlow()

    fun openAssistant() {
        _uiState.update { it.copy(isOpen = true) }
    }

    fun closeAssistant() {
        _uiState.update { it.copy(isOpen = false) }
    }

    fun clearConversation() {
        _uiState.update {
            it.copy(
                messages = emptyList(),
                generationState = AiGenerationState.Idle
            )
        }
    }

    fun sendMessage(rawPrompt: String, lang: Language) {
        val prompt = rawPrompt.trim()
        if (prompt.isEmpty() || _uiState.value.isGenerating) return

        val historySnapshot = _uiState.value.messages
        val userMsg = AiChatMessage(isFromUser = true, text = prompt)

        _uiState.update {
            it.copy(
                messages = it.messages + userMsg,
                generationState = AiGenerationState.Loading
            )
        }

        viewModelScope.launch {
            val accumulatedText = StringBuilder()
            try {
                val chatHistory = historySnapshot.map { msg ->
                    content(role = if (msg.isFromUser) "user" else "model") {
                        text(msg.text)
                    }
                }
                val chat = model.startChat(history = chatHistory)
                val langHint = if (lang == Language.HI) {
                    "यदि प्रश्न हिंदी में हो या भाषा स्पष्ट न हो तो कृपया हिंदी में उत्तर दें।\n\n"
                } else {
                    ""
                }

                withTimeout(INFERENCE_TIMEOUT_MS) {
                    chat.sendMessageStream(langHint + prompt).collect { chunk ->
                        val chunkText = chunk.text.orEmpty()
                        if (chunkText.isNotEmpty()) {
                            accumulatedText.append(chunkText)
                            _uiState.update { state ->
                                state.copy(
                                    generationState = AiGenerationState.Streaming(
                                        accumulatedText.toString()
                                    )
                                )
                            }
                        }
                    }
                }

                val finalText = accumulatedText.toString().trim()
                if (finalText.isNotEmpty()) {
                    _uiState.update { state ->
                        state.copy(
                            messages = state.messages + AiChatMessage(
                                isFromUser = false,
                                text = finalText
                            ),
                            generationState = AiGenerationState.Success(finalText)
                        )
                    }
                } else {
                    _uiState.update { state ->
                        state.copy(
                            generationState = AiGenerationState.Error(
                                if (lang == Language.HI) {
                                    "मॉडल से कोई उत्तर प्राप्त नहीं हुआ। कृपया पुनः प्रयास करें।"
                                } else {
                                    "Model returned an empty response. Please try again."
                                }
                            )
                        )
                    }
                }
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "Gemini streaming timed out after 60s", e)
                _uiState.update { state ->
                    state.copy(
                        generationState = AiGenerationState.Error(
                            if (lang == Language.HI) {
                                "अनुरोध का समय समाप्त हो गया (60 सेकंड)। कृपया पुनः प्रयास करें।"
                            } else {
                                "Generation timed out after 60 seconds. Please try again."
                            }
                        )
                    )
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "Firebase AI Logic generation failed", e)
                _uiState.update { state ->
                    state.copy(
                        generationState = AiGenerationState.Error(
                            e.localizedMessage ?: "AI generation failed. Please try again."
                        )
                    )
                }
            }
        }
    }
}
