package org.jayatusuryapunj.suryapunj.ui.components

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import org.jayatusuryapunj.suryapunj.R
import org.jayatusuryapunj.suryapunj.ai.AiAssistantUiState
import org.jayatusuryapunj.suryapunj.ai.AiChatMessage
import org.jayatusuryapunj.suryapunj.ai.AiGenerationState
import org.jayatusuryapunj.suryapunj.model.Language
import org.jayatusuryapunj.suryapunj.ui.theme.AmberBorder
import org.jayatusuryapunj.suryapunj.ui.theme.AmberContainer
import org.jayatusuryapunj.suryapunj.ui.theme.AmberDarkText
import org.jayatusuryapunj.suryapunj.ui.theme.AmberGold
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonBorder
import org.jayatusuryapunj.suryapunj.ui.theme.CrimsonLightBg
import org.jayatusuryapunj.suryapunj.ui.theme.DeepSaffron
import org.jayatusuryapunj.suryapunj.ui.theme.OrangeAccent
import org.jayatusuryapunj.suryapunj.ui.theme.PureWhite
import org.jayatusuryapunj.suryapunj.ui.theme.RoyalCrimson
import org.jayatusuryapunj.suryapunj.ui.theme.SaffronPrimary
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBody
import org.jayatusuryapunj.suryapunj.ui.theme.SlateBorder
import org.jayatusuryapunj.suryapunj.ui.theme.SlateInk
import org.jayatusuryapunj.suryapunj.ui.theme.SlateMuted
import org.jayatusuryapunj.suryapunj.ui.theme.SoftAmberSurface
import org.jayatusuryapunj.suryapunj.ui.theme.WarmCream

private data class QuickPromptSuggestion(
    val titleHi: String,
    val titleEn: String,
    val promptHi: String,
    val promptEn: String
)

private val QUICK_PROMPTS = listOf(
    QuickPromptSuggestion(
        titleHi = "सम्मेलन तिथि, स्थान व पंजीयन प्रक्रिया",
        titleEn = "Sammelan Date, Venue & Registration",
        promptHi = "कर्मा क्षत्रिय राजपूत एकता सम्मेलन 2026 की तिथि, स्थान और ऑनलाइन पंजीयन की पूरी प्रक्रिया संक्षेप में बताएं।",
        promptEn = "Tell me the date, venue, and registration steps for Karma Kshatriya Rajput Ekta Sammelan 2026."
    ),
    QuickPromptSuggestion(
        titleHi = "वैवाहिक परिचय (बायोडाटा) विवरण लिखवाएं",
        titleEn = "Draft a Matrimonial Biodata Summary",
        promptHi = "विवाह योग्य युवक-युवती परिचय सम्मेलन फॉर्म के लिए एक शालीन और प्रभावशाली 'अभ्यर्थी का संक्षिप्त परिचय' (About Candidate) हिंदी में लिखने का नमूना दें।",
        promptEn = "Draft a respectful, polished 'About Candidate' paragraph for the Karma Matrimonial Parichay registration form."
    ),
    QuickPromptSuggestion(
        titleHi = "मेधावी छात्र (75%+) व समाज गौरव पात्रता",
        titleEn = "Meritorious Student & Samaj Gaurav Eligibility",
        promptHi = "मेधावी छात्र सम्मान (75%+) और समाज गौरव सम्मान के लिए पात्रता व आवश्यक विवरण क्या हैं?",
        promptEn = "What are the eligibility criteria and details needed for the Meritorious Student (75%+) and Samaj Gaurav awards?"
    ),
    QuickPromptSuggestion(
        titleHi = "जयतु सूर्य पुंज संस्था के उद्देश्य",
        titleEn = "About Jayatu Surya Punj Sanstha",
        promptHi = "जयतु सूर्य पुंज जन कल्याण बहुआयामी संस्था, शाहपुर और इसके मूल सिद्धांतों (सेवा, समर्पण, सहयोग, संकल्प) के बारे में बताएं।",
        promptEn = "Tell me about Jayatu Surya Punj Jan Kalyan Bahuayami Sanstha, Shahpur, and its four core values."
    )
)

@Composable
fun AiAssistantModal(
    aiState: AiAssistantUiState,
    lang: Language,
    onDismiss: () -> Unit,
    onClear: () -> Unit,
    onSend: (String) -> Unit
) {
    if (!aiState.isOpen) return

    var inputText by rememberSaveable { mutableStateOf("") }
    val listState = rememberLazyListState()
    val context = LocalContext.current

    val sendCurrentPrompt = {
        val trimmed = inputText.trim()
        if (trimmed.isNotEmpty() && !aiState.isGenerating) {
            inputText = ""
            onSend(trimmed)
        }
    }

    LaunchedEffect(aiState.messages.size, aiState.generationState) {
        val totalItems = aiState.messages.size +
            if (aiState.generationState is AiGenerationState.Loading ||
                aiState.generationState is AiGenerationState.Streaming ||
                aiState.generationState is AiGenerationState.Error
            ) 1 else 0
        if (totalItems > 0) {
            listState.animateScrollToItem(totalItems - 1)
        }
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            dismissOnBackPress = true,
            dismissOnClickOutside = true
        )
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.94f)
                .widthIn(max = 560.dp)
                .fillMaxHeight(0.86f)
                .imePadding()
                .border(1.5.dp, AmberBorder, RoundedCornerShape(28.dp))
                .testTag("ai_assistant_dialog"),
            shape = RoundedCornerShape(28.dp),
            color = WarmCream,
            shadowElevation = 12.dp
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.horizontalGradient(
                                colors = listOf(SaffronPrimary, OrangeAccent, RoyalCrimson)
                            )
                        )
                        .padding(start = 16.dp, end = 8.dp, top = 12.dp, bottom = 12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(PureWhite.copy(alpha = 0.2f))
                            .border(1.dp, AmberGold.copy(alpha = 0.7f), CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Default.AutoAwesome,
                            contentDescription = null,
                            tint = AmberGold,
                            modifier = Modifier.size(22.dp)
                        )
                    }

                    Spacer(modifier = Modifier.width(12.dp))

                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (lang == Language.HI) "सूर्यपुंज AI सहायक" else "SuryaPunj AI Assistant",
                            style = MaterialTheme.typography.titleMedium,
                            color = PureWhite,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = if (lang == Language.HI) {
                                "कर्मा सम्मेलन एवं संस्था मार्गदर्शन"
                            } else {
                                "Karma Sammelan & Sanstha Guide"
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = AmberContainer
                        )
                    }

                    if (aiState.messages.isNotEmpty() || aiState.generationState is AiGenerationState.Error) {
                        IconButton(
                            onClick = onClear,
                            enabled = !aiState.isGenerating,
                            modifier = Modifier
                                .size(48.dp)
                                .testTag("ai_clear_chat_button")
                        ) {
                            Icon(
                                imageVector = Icons.Default.DeleteOutline,
                                contentDescription = stringResource(R.string.cd_clear_chat),
                                tint = PureWhite
                            )
                        }
                    }

                    IconButton(
                        onClick = onDismiss,
                        modifier = Modifier
                            .size(48.dp)
                            .testTag("ai_close_button")
                    ) {
                        Icon(
                            imageVector = Icons.Default.Close,
                            contentDescription = stringResource(R.string.cd_close_dialog),
                            tint = PureWhite
                        )
                    }
                }

                // Body (Empty State or Chat Messages)
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxWidth()
                ) {
                    if (aiState.messages.isEmpty() && aiState.generationState is AiGenerationState.Idle) {
                        LazyColumn(
                            modifier = Modifier.fillMaxSize(),
                            contentPadding = PaddingValues(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            item {
                                Surface(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .border(1.dp, AmberBorder, RoundedCornerShape(20.dp)),
                                    shape = RoundedCornerShape(20.dp),
                                    color = PureWhite
                                ) {
                                    Column(
                                        modifier = Modifier.padding(16.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                        verticalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        Text(
                                            text = if (lang == Language.HI) {
                                                "नमस्ते! मैं आपकी कैसे सहायता कर सकता हूँ?"
                                            } else {
                                                "Namaste! How can I assist you today?"
                                            },
                                            style = MaterialTheme.typography.titleSmall,
                                            color = RoyalCrimson,
                                            fontWeight = FontWeight.ExtraBold,
                                            textAlign = TextAlign.Center
                                        )
                                        Text(
                                            text = if (lang == Language.HI) {
                                                "सम्मेलन की जानकारी, पंजीयन मार्गदर्शन, वैवाहिक बायोडाटा ड्राफ्ट या समाज गौरव विवरण के लिए नीचे किसी विषय पर टैप करें या अपना प्रश्न लिखें।"
                                            } else {
                                                "Tap a quick topic below or ask anything about Sammelan details, registration steps, matrimonial bio drafting, or Sanstha initiatives."
                                            },
                                            style = MaterialTheme.typography.bodySmall,
                                            color = SlateBody,
                                            textAlign = TextAlign.Center
                                        )
                                    }
                                }
                            }

                            items(QUICK_PROMPTS.size) { index ->
                                val item = QUICK_PROMPTS[index]
                                Surface(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .heightIn(min = 48.dp)
                                        .testTag("ai_prompt_chip_$index")
                                        .clip(RoundedCornerShape(16.dp))
                                        .border(1.dp, AmberBorder, RoundedCornerShape(16.dp))
                                        .clickable {
                                            onSend(if (lang == Language.HI) item.promptHi else item.promptEn)
                                        },
                                    shape = RoundedCornerShape(16.dp),
                                    color = SoftAmberSurface
                                ) {
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(horizontal = 14.dp, vertical = 12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.AutoAwesome,
                                            contentDescription = null,
                                            tint = DeepSaffron,
                                            modifier = Modifier.size(16.dp)
                                        )
                                        Text(
                                            text = if (lang == Language.HI) item.titleHi else item.titleEn,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = AmberDarkText,
                                            fontWeight = FontWeight.SemiBold,
                                            modifier = Modifier.weight(1f)
                                        )
                                    }
                                }
                            }
                        }
                    } else {
                        LazyColumn(
                            state = listState,
                            modifier = Modifier.fillMaxSize(),
                            contentPadding = PaddingValues(14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            items(aiState.messages, key = { it.id }) { message ->
                                ChatMessageBubble(
                                    message = message,
                                    lang = lang,
                                    onCopy = { copyToClipboard(context, message.text, lang) }
                                )
                            }

                            when (val gen = aiState.generationState) {
                                is AiGenerationState.Loading -> {
                                    item(key = "ai_loading") {
                                        Row(
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(18.dp))
                                                .background(PureWhite)
                                                .border(1.dp, AmberBorder, RoundedCornerShape(18.dp))
                                                .padding(horizontal = 14.dp, vertical = 12.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                                        ) {
                                            CircularProgressIndicator(
                                                modifier = Modifier.size(16.dp),
                                                strokeWidth = 2.dp,
                                                color = SaffronPrimary
                                            )
                                            Text(
                                                text = if (lang == Language.HI) "उत्तर तैयार हो रहा है..." else "Thinking...",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = AmberDarkText
                                            )
                                        }
                                    }
                                }

                                is AiGenerationState.Streaming -> {
                                    item(key = "ai_streaming") {
                                        Surface(
                                            modifier = Modifier
                                                .fillMaxWidth(0.92f)
                                                .border(1.dp, AmberBorder, RoundedCornerShape(18.dp)),
                                            shape = RoundedCornerShape(18.dp),
                                            color = PureWhite
                                        ) {
                                            Column(modifier = Modifier.padding(14.dp)) {
                                                Text(
                                                    text = gen.partialText,
                                                    style = MaterialTheme.typography.bodyMedium,
                                                    color = SlateInk
                                                )
                                            }
                                        }
                                    }
                                }

                                is AiGenerationState.Error -> {
                                    item(key = "ai_error") {
                                        Surface(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .border(1.dp, CrimsonBorder, RoundedCornerShape(16.dp)),
                                            shape = RoundedCornerShape(16.dp),
                                            color = CrimsonLightBg
                                        ) {
                                            Row(
                                                modifier = Modifier.padding(12.dp),
                                                verticalAlignment = Alignment.Top,
                                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                                            ) {
                                                Icon(
                                                    imageVector = Icons.Default.ErrorOutline,
                                                    contentDescription = null,
                                                    tint = RoyalCrimson,
                                                    modifier = Modifier.size(18.dp)
                                                )
                                                Text(
                                                    text = gen.message,
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = RoyalCrimson
                                                )
                                            }
                                        }
                                    }
                                }

                                AiGenerationState.Idle,
                                is AiGenerationState.Success -> Unit
                            }
                        }
                    }
                }

                HorizontalDivider(color = AmberBorder)

                // Input Bar
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(PureWhite)
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(
                        value = inputText,
                        onValueChange = { inputText = it },
                        modifier = Modifier
                            .weight(1f)
                            .testTag("ai_prompt_input"),
                        placeholder = {
                            Text(
                                text = if (lang == Language.HI) {
                                    "अपना प्रश्न हिंदी या English में लिखें..."
                                } else {
                                    "Ask in Hindi or English..."
                                },
                                style = MaterialTheme.typography.bodySmall,
                                color = SlateMuted
                            )
                        },
                        maxLines = 4,
                        enabled = !aiState.isGenerating,
                        shape = RoundedCornerShape(16.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = SaffronPrimary,
                            unfocusedBorderColor = SlateBorder,
                            focusedContainerColor = SoftAmberSurface,
                            unfocusedContainerColor = WarmCream
                        ),
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Send),
                        keyboardActions = KeyboardActions(onSend = { sendCurrentPrompt() })
                    )

                    val canSend = inputText.isNotBlank() && !aiState.isGenerating
                    IconButton(
                        onClick = sendCurrentPrompt,
                        enabled = canSend,
                        modifier = Modifier
                            .size(48.dp)
                            .clip(CircleShape)
                            .background(if (canSend) SaffronPrimary else SlateBorder)
                            .testTag("ai_send_button")
                    ) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.Send,
                            contentDescription = stringResource(R.string.cd_send_message),
                            tint = if (canSend) PureWhite else SlateMuted
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ChatMessageBubble(
    message: AiChatMessage,
    lang: Language,
    onCopy: () -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = if (message.isFromUser) Arrangement.End else Arrangement.Start
    ) {
        if (message.isFromUser) {
            Surface(
                modifier = Modifier.fillMaxWidth(0.84f),
                shape = RoundedCornerShape(
                    topStart = 18.dp,
                    topEnd = 4.dp,
                    bottomStart = 18.dp,
                    bottomEnd = 18.dp
                ),
                color = SaffronPrimary
            ) {
                Text(
                    text = message.text,
                    style = MaterialTheme.typography.bodyMedium,
                    color = PureWhite,
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                )
            }
        } else {
            Surface(
                modifier = Modifier
                    .fillMaxWidth(0.92f)
                    .border(
                        width = 1.dp,
                        color = AmberBorder,
                        shape = RoundedCornerShape(
                            topStart = 4.dp,
                            topEnd = 18.dp,
                            bottomStart = 18.dp,
                            bottomEnd = 18.dp
                        )
                    ),
                shape = RoundedCornerShape(
                    topStart = 4.dp,
                    topEnd = 18.dp,
                    bottomStart = 18.dp,
                    bottomEnd = 18.dp
                ),
                color = PureWhite
            ) {
                Column(modifier = Modifier.padding(start = 14.dp, end = 10.dp, top = 12.dp, bottom = 6.dp)) {
                    SelectionContainer {
                        Text(
                            text = message.text,
                            style = MaterialTheme.typography.bodyMedium,
                            color = SlateInk
                        )
                    }
                    Spacer(modifier = Modifier.height(4.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.End
                    ) {
                        Row(
                            modifier = Modifier
                                .heightIn(min = 36.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .clickable(onClick = onCopy)
                                .padding(horizontal = 8.dp, vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.ContentCopy,
                                contentDescription = stringResource(R.string.cd_copy_response),
                                tint = DeepSaffron,
                                modifier = Modifier.size(14.dp)
                            )
                            Text(
                                text = if (lang == Language.HI) "कॉपी करें" else "Copy",
                                style = MaterialTheme.typography.labelSmall,
                                color = DeepSaffron,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }
            }
        }
    }
}

private fun copyToClipboard(context: Context, text: String, lang: Language) {
    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
    clipboard?.setPrimaryClip(ClipData.newPlainText("SuryaPunj AI", text))
    val msg = if (lang == Language.HI) "क्लिपबोर्ड पर कॉपी किया गया" else "Copied to clipboard"
    Toast.makeText(context, msg, Toast.LENGTH_SHORT).show()
}
