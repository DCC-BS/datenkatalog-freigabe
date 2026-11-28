import { consola } from "consola";

const MAIL_SEND_SCOPES = ["Mail.Send"];

export async function getMailSendAccessToken(
    session: SessionUser,
): Promise<string | null> {
    const msalClient = getMsalClient();
    const accounts = await msalClient.getTokenCache().getAllAccounts();
    const account = accounts.find(
        (candidate) => candidate.localAccountId === String(session.id),
    );

    if (!account) {
        consola.warn(
            `No MSAL account cached for ${session.email}; sign in again to send mail`,
        );
        return null;
    }

    try {
        const result = await msalClient.acquireTokenSilent({
            account,
            scopes: MAIL_SEND_SCOPES,
        });
        return result.accessToken;
    } catch (error) {
        consola.error(
            `Could not acquire Mail.Send token for ${session.email}`,
            error,
        );
        return null;
    }
}
