package com.storescanmobile.clerk;

import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import com.clerk.api.Clerk;
import com.clerk.api.auth.HostedAuthMode;
import com.clerk.api.hostedauth.HostedAuthCancellationException;
import com.clerk.api.network.ClerkPaginatedResponse;
import com.clerk.api.network.model.client.Client;
import com.clerk.api.network.model.error.ClerkErrorResponse;
import com.clerk.api.network.model.verification.Verification;
import com.clerk.api.network.serialization.ClerkResult;
import com.clerk.api.organizations.OrganizationMembership;
import com.clerk.api.session.GetTokenOptions;
import com.clerk.api.session.Session;
import com.clerk.api.user.UserKt;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import java.util.Objects;
import java.util.function.Consumer;
import kotlin.ResultKt;
import kotlin.Unit;
import kotlin.coroutines.Continuation;
import kotlin.coroutines.CoroutineContext;
import kotlin.coroutines.intrinsics.IntrinsicsKt;
import kotlinx.coroutines.CoroutineScope;
import kotlinx.coroutines.CoroutineScopeKt;
import kotlinx.coroutines.flow.FlowKt;

public final class StoreScanClerkModule extends ReactContextBaseJavaModule {
    private static final String SESSION_EVENT = "StoreScanClerkSessionChanged";
    private static final String AUTH_ERROR = "CLERK_UNAVAILABLE";
    private final Clerk clerk = Clerk.INSTANCE;
    private final ReactApplicationContext context;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final CoroutineScope scope = CoroutineScopeKt.MainScope();
    private String lastSessionId;
    private String lastOrganizationId;

    StoreScanClerkModule(ReactApplicationContext context) {
        super(context);
        this.context = context;
        FlowKt.launchIn(FlowKt.onEach(clerk.getSessionFlow(), (session, continuation) -> {
            String next = session != null && session.getStatus() == Session.SessionStatus.ACTIVE
                    ? session.getId() : null;
            String organizationId = next == null ? null : session.getLastActiveOrganizationId();
            if (!Objects.equals(lastSessionId, next) || !Objects.equals(lastOrganizationId, organizationId)) {
                lastSessionId = next;
                lastOrganizationId = organizationId;
                if (context.hasActiveReactInstance()) {
                    WritableMap identity = Arguments.createMap();
                    identity.putString("sessionId", next);
                    identity.putString("organizationId", organizationId);
                    context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                            .emit(SESSION_EVENT, identity);
                }
            }
            return Unit.INSTANCE;
        }), scope);
    }

    @Override
    public String getName() {
        return "StoreScanClerk";
    }

    @ReactMethod
    public void restore(String publishableKey, Promise promise) {
        main.post(() -> {
            try {
                if (clerk.getPublishableKey() == null) {
                    clerk.initialize(context.getApplicationContext(), publishableKey);
                } else if (!publishableKey.equals(clerk.getPublishableKey())) {
                    fail(promise);
                    return;
                } else if (clerk.getInitializationError().getValue() != null) {
                    clerk.reinitialize();
                }
                awaitInitialization(SystemClock.elapsedRealtime() + 15_000, promise);
            } catch (RuntimeException error) {
                fail(promise);
            }
        });
    }

    private void awaitInitialization(long deadline, Promise promise) {
        if (Boolean.TRUE.equals(clerk.isInitialized().getValue())) {
            try {
                promise.resolve(snapshot());
            } catch (RuntimeException error) {
                fail(promise);
            }
        } else if (SystemClock.elapsedRealtime() >= deadline) {
            fail(promise);
        } else {
            main.postDelayed(() -> awaitInitialization(deadline, promise), 150);
        }
    }

    @ReactMethod
    public void refreshSession(Promise promise) {
        this.<Client>execute(clerk::refreshClient, result -> {
            requireSuccess(result);
            promise.resolve(snapshot());
        }, promise);
    }

    @ReactMethod
    public void start(String mode, Promise promise) {
        if (!"sign-in".equals(mode) && !"sign-up".equals(mode)) {
            fail(promise);
            return;
        }
        HostedAuthMode destination = "sign-up".equals(mode)
                ? HostedAuthMode.SIGN_UP : HostedAuthMode.SIGN_IN;
        String callback = "clerk://" + context.getPackageName() + ".callback";
        this.<Session>execute(
                continuation -> clerk.getAuth().startHostedAuth(destination, callback, continuation),
                result -> {
                    if (result instanceof ClerkResult.Failure<?> failure
                            && failure.getThrowable() instanceof HostedAuthCancellationException) {
                        promise.resolve(false);
                        return;
                    }
                    requireSuccess(result);
                    promise.resolve(true);
                },
                promise);
    }

    @ReactMethod
    public void getMemberships(String sessionId, Promise promise) {
        this.<ClerkPaginatedResponse<OrganizationMembership>>execute(
                continuation -> UserKt.getOrganizationMemberships(
                        requireSession(sessionId, null).getUser(), 2, 0, continuation),
                result -> {
                    requireSession(sessionId, null);
                    var memberships = requireSuccess(result);
                    var data = memberships.getData();
                    int count = memberships.getTotalCount();
                    if (count < 0 || (count == 0 && !data.isEmpty())) {
                        throw new IllegalStateException("Clerk returned invalid membership data");
                    }
                    count = Math.max(count, data.size());
                    WritableMap value = Arguments.createMap();
                    value.putInt("count", count);
                    OrganizationMembership membership = count == 1 && data.size() == 1 ? data.get(0) : null;
                    value.putString("organizationId", membership == null ? null : membership.getOrganization().getId());
                    value.putString("role", membership == null ? null : membership.getRole());
                    promise.resolve(value);
                },
                promise);
    }

    @ReactMethod
    public void activateOrganization(String sessionId, String organizationId, Promise promise) {
        this.<Session>execute(
                continuation -> {
                    requireSession(sessionId, null);
                    return clerk.getAuth().setActive(sessionId, organizationId, continuation);
                },
                result -> {
                    requireSuccess(result);
                    requireSession(sessionId, organizationId);
                    promise.resolve(null);
                },
                promise);
    }

    @ReactMethod
    public void getFreshToken(String sessionId, String organizationId, Promise promise) {
        this.<String>execute(
                continuation -> {
                    requireSession(sessionId, organizationId);
                    return clerk.getAuth().getToken(new GetTokenOptions(null, true, 10L), continuation);
                },
                result -> {
                    requireSession(sessionId, organizationId);
                    String token = requireSuccess(result);
                    if (token.trim().isEmpty()) {
                        fail(promise);
                    } else {
                        promise.resolve(token);
                    }
                },
                promise);
    }

    @ReactMethod
    public void signOut(Promise promise) {
        this.<Unit>execute(
                continuation -> clerk.getAuth().signOut(null, continuation),
                result -> {
                    if (clerk.getSession() != null) {
                        fail(promise);
                    } else {
                        promise.resolve(null);
                    }
                },
                promise);
    }

    @ReactMethod
    public void addListener(String eventName) {}

    @ReactMethod
    public void removeListeners(double count) {}

    @Override
    public void invalidate() {
        main.removeCallbacksAndMessages(null);
        CoroutineScopeKt.cancel(scope, null);
        super.invalidate();
    }

    private WritableMap snapshot() {
        Session session = clerk.getActiveSession();
        if (session == null) {
            return null;
        }
        var user = Objects.requireNonNull(session.getUser());
        WritableMap value = Arguments.createMap();
        value.putString("id", session.getId());
        value.putString("userId", user.getId());
        value.putString("organizationId", session.getLastActiveOrganizationId());
        WritableMap profile = Arguments.createMap();
        profile.putString("firstName", user.getFirstName());
        profile.putString("lastName", user.getLastName());
        profile.putString("imageUrl", user.getHasImage() ? user.getImageUrl() : null);
        var primaryEmail = user.getPrimaryEmailAddress();
        if (primaryEmail != null && primaryEmail.getVerification() != null
                && primaryEmail.getVerification().getStatus() == Verification.Status.VERIFIED) {
            profile.putString("email", primaryEmail.getEmailAddress());
        }
        value.putMap("profile", profile);
        return value;
    }

    private Session requireSession(String sessionId, String organizationId) {
        Session session = clerk.getActiveSession();
        if (session == null || session.getUser() == null || !sessionId.equals(session.getId())
                || (organizationId != null
                    && !organizationId.equals(session.getLastActiveOrganizationId()))) {
            throw new IllegalStateException("The active Clerk session changed");
        }
        return session;
    }

    @SuppressWarnings("unchecked")
    private static <T> T requireSuccess(ClerkResult<T, ClerkErrorResponse> result) {
        if (result instanceof ClerkResult.Success<?> success) {
            return (T) success.getValue();
        }
        throw new IllegalStateException("Clerk operation failed");
    }

    private static void fail(Promise promise) {
        promise.reject(AUTH_ERROR, "StoreScan could not complete secure authentication");
    }

    @FunctionalInterface
    private interface SuspendCall<T> {
        Object invoke(Continuation<? super ClerkResult<T, ClerkErrorResponse>> continuation);
    }

    private <T> void execute(
            SuspendCall<T> call, Consumer<ClerkResult<T, ClerkErrorResponse>> complete, Promise promise) {
        main.post(() -> {
            Continuation<ClerkResult<T, ClerkErrorResponse>> continuation = new Continuation<>() {
                @Override
                public CoroutineContext getContext() {
                    return scope.getCoroutineContext();
                }

                @Override
                @SuppressWarnings("unchecked")
                public void resumeWith(Object result) {
                    try {
                        ResultKt.throwOnFailure(result);
                        complete.accept((ClerkResult<T, ClerkErrorResponse>) result);
                    } catch (Exception error) {
                        fail(promise);
                    }
                }
            };
            try {
                Object result = call.invoke(continuation);
                if (result != IntrinsicsKt.getCOROUTINE_SUSPENDED()) {
                    continuation.resumeWith(result);
                }
            } catch (Exception error) {
                fail(promise);
            }
        });
    }
}
