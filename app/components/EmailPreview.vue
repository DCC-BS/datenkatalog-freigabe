<script lang="ts" setup>
const props = withDefaults(
    defineProps<{
        disabled: boolean;
        mode?: "mailto" | "graph";
    }>(),
    { mode: "mailto" },
);

const recipient = defineModel<string>("recipient", { required: true });
const subject = defineModel<string>("subject", { required: true });
const body = defineModel<string>("body", { required: true });

const { t } = useI18n();
const toast = useToast();
const sending = ref(false);

async function copyToClipboard(text: string) {
    await navigator.clipboard.writeText(text);
    toast.add({ title: t("email.copied"), color: "success" });
}

function openMailProgram() {
    window.location.href = buildMailtoLink(
        recipient.value,
        subject.value,
        body.value,
    );
}

async function sendMail() {
    sending.value = true;
    try {
        await $fetch("/api/send-mail", {
            method: "POST",
            body: {
                to: recipient.value,
                subject: subject.value,
                body: body.value,
            },
        });
        toast.add({
            title: t("email.sent", { recipient: recipient.value }),
            color: "success",
        });
    } catch (error) {
        const data = (error as { data?: { data?: { code?: string } } }).data;
        const code = data?.data?.code ?? "UNKNOWN";
        toast.add({
            title: t("email.sendFailed"),
            description:
                code === "MAIL_SEND_TOKEN_UNAVAILABLE"
                    ? t("email.sendTokenUnavailable")
                    : t("errors.code", { code }),
            color: "error",
        });
    } finally {
        sending.value = false;
    }
}
</script>

<template>
    <div class="flex flex-col gap-4">
        <div>
            <h2 class="text-lg font-semibold">
                {{ props.mode === "graph" ? t("email.testLabel") : t("email.label") }}
            </h2>
        </div>

        <UFormField :label="t('email.recipient')">
            <UInput
                v-model="recipient"
                type="email"
                :readonly="props.mode === 'mailto'"
                class="w-full"
            />
        </UFormField>
        <UFormField :label="t('email.subject')">
            <UInput v-model="subject" class="w-full" :disabled="props.disabled" />
        </UFormField>
        <UFormField :label="t('email.body')" :help="t('email.editHint')">
            <UTextarea
                v-model="body"
                autoresize
                :rows="12"
                class="w-full"
                :disabled="props.disabled"
            />
        </UFormField>
        <div class="flex flex-wrap items-center gap-2">
            <UButton
                icon="i-lucide-copy"
                variant="outline"
                :label="t('email.copySubject')"
                :disabled="props.disabled"
                @click="copyToClipboard(subject)"
            />
            <UButton
                icon="i-lucide-copy"
                variant="outline"
                :label="t('email.copyBody')"
                :disabled="props.disabled"
                @click="copyToClipboard(body)"
            />
            <UButton
                v-if="props.mode === 'mailto'"
                icon="i-lucide-mail"
                :label="t('email.openMail')"
                :disabled="props.disabled"
                @click="openMailProgram"
            />
            <UButton
                v-else
                icon="i-lucide-send"
                :label="t('email.sendTest')"
                :loading="sending"
                :disabled="props.disabled || !recipient.trim()"
                @click="sendMail"
            />
        </div>
        <p v-if="props.mode === 'mailto'" class="text-sm text-muted">
            {{ t("email.mailtoHint") }}
        </p>
        <p v-else class="text-sm text-muted">{{ t("email.sendTestHint") }}</p>
    </div>
</template>
