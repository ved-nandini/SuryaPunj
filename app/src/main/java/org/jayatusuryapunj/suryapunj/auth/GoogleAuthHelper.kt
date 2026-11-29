package org.jayatusuryapunj.suryapunj.auth

import android.content.Context
import android.util.Log
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.firebase.Firebase
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.auth.auth
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.callbackFlow
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import org.jayatusuryapunj.suryapunj.R

sealed class GoogleSignInResult {
    data class Success(val user: FirebaseUser) : GoogleSignInResult()
    data class Cancelled(val message: String) : GoogleSignInResult()
    data class Failure(val message: String) : GoogleSignInResult()
}

object GoogleAuthHelper {

    private const val TAG = "Auth"

    fun observeAuthState(): Flow<FirebaseUser?> = callbackFlow {
        val auth = Firebase.auth
        val listener = FirebaseAuth.AuthStateListener { firebaseAuth ->
            trySend(firebaseAuth.currentUser)
        }
        auth.addAuthStateListener(listener)
        trySend(auth.currentUser)
        awaitClose { auth.removeAuthStateListener(listener) }
    }

    /**
     * Silent startup auto sign-in using GetGoogleIdOption (single option per request).
     * Does not interrupt the user if no previously authorized account exists.
     */
    suspend fun attemptAutoSignIn(context: Context): FirebaseUser? {
        if (Firebase.auth.currentUser != null) return Firebase.auth.currentUser
        return try {
            val clientId = context.getString(R.string.default_web_client_id)
            val credentialManager = CredentialManager.create(context)
            val googleIdOption = GetGoogleIdOption.Builder()
                .setFilterByAuthorizedAccounts(true)
                .setServerClientId(clientId)
                .setAutoSelectEnabled(true)
                .build()
            val request = GetCredentialRequest.Builder()
                .addCredentialOption(googleIdOption)
                .build()
            val result = credentialManager.getCredential(context, request)
            val credential = result.credential
            if (credential is CustomCredential &&
                credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
            ) {
                val googleIdTokenCredential = GoogleIdTokenCredential.createFrom(credential.data)
                val firebaseCred = GoogleAuthProvider.getCredential(googleIdTokenCredential.idToken, null)
                val authResult = Firebase.auth.signInWithCredential(firebaseCred).await()
                authResult.user
            } else {
                null
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: NoCredentialException) {
            Log.d(TAG, "No previously authorized Google account for silent auto sign-in.")
            null
        } catch (e: GetCredentialCancellationException) {
            Log.w(TAG, "Silent Google auto sign-in cancelled.", e)
            null
        } catch (e: Exception) {
            Log.w(TAG, "Silent Google auto sign-in skipped: ${e.message}")
            null
        }
    }

    /**
     * Interactive Google Sign-In using GetSignInWithGoogleOption (single option per request).
     */
    suspend fun onGoogleSignInClicked(context: Context): GoogleSignInResult {
        return try {
            val clientId = context.getString(R.string.default_web_client_id)
            val credentialManager = CredentialManager.create(context)
            val signInWithGoogleOption = GetSignInWithGoogleOption.Builder(serverClientId = clientId)
                .build()
            val request = GetCredentialRequest.Builder()
                .addCredentialOption(signInWithGoogleOption)
                .build()

            val result = credentialManager.getCredential(context, request)
            val credential = result.credential
            if (credential is CustomCredential &&
                credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
            ) {
                val googleIdTokenCredential = GoogleIdTokenCredential.createFrom(credential.data)
                val firebaseCred = GoogleAuthProvider.getCredential(googleIdTokenCredential.idToken, null)
                val authResult = Firebase.auth.signInWithCredential(firebaseCred).await()
                val user = authResult.user
                if (user != null) {
                    GoogleSignInResult.Success(user)
                } else {
                    GoogleSignInResult.Failure("Authentication succeeded without a user session.")
                }
            } else {
                GoogleSignInResult.Failure("Unsupported credential type returned.")
            }
        } catch (e: CancellationException) {
            throw e
        } catch (e: GetCredentialCancellationException) {
            Log.w(TAG, "Google sign-in cancelled by user or signing certificate mismatch.", e)
            GoogleSignInResult.Cancelled("Sign-in was cancelled. Please select an account to continue.")
        } catch (e: GetCredentialException) {
            Log.e(TAG, "Google sign-in credential error: ${e.type} - ${e.message}", e)
            GoogleSignInResult.Failure(e.message ?: "Unable to sign in with Google.")
        } catch (e: Exception) {
            Log.e(TAG, "Unexpected error during Google sign-in: ${e.message}", e)
            GoogleSignInResult.Failure(e.message ?: "Unexpected sign-in error.")
        }
    }

    /**
     * Clears Credential Manager state and signs out Firebase Auth inside NonCancellable.
     */
    suspend fun signOut(context: Context) {
        withContext(NonCancellable) {
            runCatching {
                val credentialManager = CredentialManager.create(context)
                credentialManager.clearCredentialState(ClearCredentialStateRequest())
            }.onFailure { err ->
                Log.w(TAG, "clearCredentialState warning: ${err.message}")
            }
            Firebase.auth.signOut()
        }
    }
}
