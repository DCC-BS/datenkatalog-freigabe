import { consola } from "consola";
import { z } from "zod";
import { plainTextEmailToHtml } from "../../app/utils/reviewRequestEmail";

const sendMailBodySchema = z.object({
    subject: z.string().trim().min(1),
    body: z.string().trim().min(1),
    to: z.email(),
});

export default defineEventHandler(async (event) => {
    const session = await requireUserSession(event);
    const parsed = sendMailBodySchema.safeParse(await readBody(event));

    if (!parsed.success) {
        throw createError({
            statusCode: 400,
            statusMessage: "Invalid mail payload",
            data: { code: "INVALID_MAIL_PAYLOAD" },
        });
    }

    const { subject, body, to } = parsed.data;
    const accessToken = await getMailSendAccessToken(session);

    if (!accessToken) {
        throw createError({
            statusCode: 401,
            statusMessage: "Mail.Send token unavailable",
            data: { code: "MAIL_SEND_TOKEN_UNAVAILABLE" },
        });
    }

    try {
        await $fetch("https://graph.microsoft.com/v1.0/me/sendMail", {
            method: "POST",
            headers: { Authorization: `Bearer ${accessToken}` },
            body: {
                message: {
                    subject,
                    body: {
                        contentType: "HTML",
                        content: plainTextEmailToHtml(body),
                    },
                    toRecipients: [{ emailAddress: { address: to } }],
                },
            },
            timeout: 30_000,
        });
    } catch (error) {
        consola.error(
            `Failed to send mail from ${session.email} to ${to}`,
            error,
        );
        throw createError({
            statusCode: 502,
            statusMessage: "Graph sendMail failed",
            data: { code: "GRAPH_SEND_MAIL_FAILED" },
        });
    }

    consola.info(`Sent mail from ${session.email} to ${to}`);
    return { ok: true };
});
