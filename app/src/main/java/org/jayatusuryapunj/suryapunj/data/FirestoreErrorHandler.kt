package org.jayatusuryapunj.suryapunj.data

import android.util.Log
import com.google.firebase.Firebase
import com.google.firebase.auth.auth
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

enum class OperationType {
    CREATE,
    UPDATE,
    DELETE,
    LIST,
    GET,
    WRITE
}

@Serializable
private data class AuthProviderInfoJson(
    val providerId: String,
    val displayName: String?,
    val email: String?,
    val photoUrl: String?
)

@Serializable
private data class AuthInfoJson(
    val userId: String?,
    val email: String?,
    val emailVerified: Boolean?,
    val isAnonymous: Boolean?,
    val providerInfo: List<AuthProviderInfoJson>
)

@Serializable
private data class FirestoreErrorJson(
    val error: String,
    val operationType: String,
    val path: String?,
    val authInfo: AuthInfoJson
)

object FirestoreErrorHandler {
    private val json = Json { encodeDefaults = true }

    fun handleFirestoreError(
        exception: Throwable,
        operationType: OperationType,
        path: String?
    ): String {
        val currentUser = runCatching { Firebase.auth.currentUser }.getOrNull()
        val payload = FirestoreErrorJson(
            error = exception.message ?: exception.javaClass.simpleName,
            operationType = operationType.name.lowercase(),
            path = path,
            authInfo = AuthInfoJson(
                userId = currentUser?.uid,
                email = currentUser?.email,
                emailVerified = currentUser?.isEmailVerified,
                isAnonymous = currentUser?.isAnonymous,
                providerInfo = currentUser?.providerData?.map { p ->
                    AuthProviderInfoJson(
                        providerId = p.providerId,
                        displayName = p.displayName,
                        email = p.email,
                        photoUrl = p.photoUrl?.toString()
                    )
                } ?: emptyList()
            )
        )
        val serialized = json.encodeToString(payload)
        Log.e("FirestoreError", serialized, exception)
        return serialized
    }
}
