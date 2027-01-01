"use client";

import dynamic from "next/dynamic";
import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import QRCode from "qrcode";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Box,
  Check,
  Download,
  FileImage,
  RefreshCw,
  RotateCcw,
  Share2,
  Trash2,
  Upload,
} from "lucide-react";

import { EVENT_INFO } from "../data-ignite/eventData";
import {
  BADGE_TEMPLATES,
  BadgeTemplateId,
  buildCardDownloadFilename,
  buildSharePayload,
  CARD_ROLES,
  CardFormInput,
  CardRole,
  CardValidationErrors,
  formatInstagramHandle,
  normalizeLinkedInDisplay,
  validateCardInput,
  validatePhotoDataUrl,
  validatePhotoFile,
} from "../utils-ignite/cardGenerator";

import { drawBadgeFrontCanvas } from "../utils-ignite/badgeCanvasTexture";
import { BadgeFlatCard } from "./BadgeFlatCard";
import { MagneticWrap } from "./MagneticButton";

const INITIAL_FORM: CardFormInput = {
  name: "",
  role: "attendee",
  badgeTemplate: "studio-white",
  linkedinUrl: "",
  instagramHandle: "",
  photoDataUrl: "",
  photoName: "",
};

const BadgeScene3D = dynamic(() => import("./BadgeScene3D"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[320px] items-center justify-center py-4">
      <span className="text-sm font-medium text-[#111216]/60">
        Loading 3D badge preview...
      </span>
    </div>
  ),
});

export function DigitalCardGenerator() {
  const [form, setForm] = useState<CardFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<CardValidationErrors>({});
  const [previewMode, setPreviewMode] = useState<"3d" | "flat">("3d");
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [isReadingPhoto, setIsReadingPhoto] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  const [shareStatus, setShareStatus] = useState<
    "idle" | "copied" | "shared" | "error"
  >("idle");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const flatCardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(EVENT_INFO.urls.eventPage, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#111216",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedRoleMeta =
    CARD_ROLES.find((r) => r.id === form.role) ?? CARD_ROLES[0];
  const activeTemplate: BadgeTemplateId = form.badgeTemplate ?? "studio-white";

  const displayName = form.name.trim() || "YOUR FULL NAME";
  const displayLinkedin = normalizeLinkedInDisplay(form.linkedinUrl);
  const displayInstagram = formatInstagramHandle(form.instagramHandle);

  const badgeParams = useMemo(
    () => ({
      name: form.name,
      bannerLabel: selectedRoleMeta.bannerLabel,
      designation: selectedRoleMeta.designation,
      badgeTemplate: activeTemplate,
      linkedin: displayLinkedin,
      instagram: displayInstagram,
      photoDataUrl: form.photoDataUrl,
    }),
    [
      form.name,
      selectedRoleMeta.bannerLabel,
      selectedRoleMeta.designation,
      activeTemplate,
      displayLinkedin,
      displayInstagram,
      form.photoDataUrl,
    ],
  );

  const updateField = <K extends keyof CardFormInput>(
    field: K,
    value: CardFormInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (
      field === "name" ||
      field === "linkedinUrl" ||
      field === "instagramHandle"
    ) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    setDownloadStatus("idle");
    setShareStatus("idle");
    setStatusMessage("");
  };

  const handlePhotoSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const photoError = validatePhotoFile(file);
    if (photoError) {
      setErrors((prev) => ({ ...prev, photo: photoError }));
      setDownloadStatus("idle");
      setStatusMessage("");
      e.target.value = "";
      return;
    }

    setIsReadingPhoto(true);
    setErrors((prev) => ({ ...prev, photo: undefined }));
    setDownloadStatus("idle");
    setStatusMessage("");

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const encodingError = validatePhotoDataUrl(result);
      if (encodingError) {
        setErrors((prev) => ({
          ...prev,
          photo: encodingError,
        }));
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      } else {
        setForm((prev) => ({
          ...prev,
          photoDataUrl: result,
          photoName: file.name,
        }));
      }
      setIsReadingPhoto(false);
    };
    reader.onerror = () => {
      setErrors((prev) => ({
        ...prev,
        photo: "Failed to load image file. Please try another photo.",
      }));
      setIsReadingPhoto(false);
    };
    reader.readAsDataURL(file);
  };

  const triggerPhotoPicker = () => {
    fileInputRef.current?.click();
  };

  const handleRemovePhoto = () => {
    setForm((prev) => ({ ...prev, photoDataUrl: "", photoName: "" }));
    setErrors((prev) => ({ ...prev, photo: undefined }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setDownloadStatus("idle");
    setStatusMessage("");
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setDownloadStatus("idle");
    setShareStatus("idle");
    setStatusMessage("");
  };

  const handleDownloadPng = async () => {
    const validation = validateCardInput(form, { requirePhoto: true });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      setDownloadStatus("error");
      setStatusMessage(
        "Please complete the required fields and upload your photo.",
      );
      return;
    }

    setIsDownloading(true);
    setDownloadStatus("idle");
    setStatusMessage("");

    try {
      let dataUrl: string | null = null;

      if (previewMode === "flat" && flatCardRef.current) {
        try {
          dataUrl = await toPng(flatCardRef.current, {
            pixelRatio: 3,
            cacheBust: false,
            backgroundColor: "#FFFFFF",
          });
        } catch {
          dataUrl = await toPng(flatCardRef.current, {
            pixelRatio: 3,
            cacheBust: false,
            skipFonts: true,
            backgroundColor: "#FFFFFF",
          });
        }
      }

      if (!dataUrl) {
        const exportCanvas = document.createElement("canvas");
        await drawBadgeFrontCanvas(exportCanvas, badgeParams);
        dataUrl = exportCanvas.toDataURL("image/png");
      }

      const link = document.createElement("a");
      link.download = buildCardDownloadFilename(form.name, form.role);
      link.href = dataUrl;
      link.click();

      setDownloadStatus("success");
      setStatusMessage("High-resolution ID badge PNG downloaded.");
    } catch {
      setDownloadStatus("error");
      setStatusMessage("Unable to export PNG right now. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  const copyTextWithFallback = async (text: string): Promise<boolean> => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }

    if (typeof document !== "undefined") {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      textarea.style.pointerEvents = "none";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        const copied = document.execCommand("copy");
        document.body.removeChild(textarea);
        return copied;
      } catch {
        document.body.removeChild(textarea);
      }
    }
    return false;
  };

  const handleShareCard = async () => {
    const validation = validateCardInput(form, { requirePhoto: false });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      setShareStatus("error");
      setStatusMessage("Please enter a valid name before sharing your card.");
      return;
    }

    const payload = buildSharePayload(
      form.name,
      form.role,
      EVENT_INFO.urls.eventPage,
    );
    const shareText = `${payload.text}\n${payload.url}`;

    try {
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function"
      ) {
        await navigator.share(payload);
        setShareStatus("shared");
        setStatusMessage("Card details shared.");
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
    }

    const copied = await copyTextWithFallback(shareText);
    if (copied) {
      setShareStatus("copied");
      setStatusMessage("Invite summary copied to clipboard.");
    } else {
      setShareStatus("error");
      setStatusMessage("Could not share or copy invite details.");
    }
  };

  const flatFallbackNode = (
    <div className="flex justify-center py-4">
      <BadgeFlatCard
        ref={flatCardRef}
        name={displayName}
        isPlaceholderName={!form.name.trim()}
        bannerLabel={selectedRoleMeta.bannerLabel}
        designation={selectedRoleMeta.designation}
        badgeTemplate={activeTemplate}
        linkedin={displayLinkedin}
        instagram={displayInstagram}
        photoDataUrl={form.photoDataUrl}
        qrDataUrl={qrDataUrl}
      />
    </div>
  );

  return (
    <section
      id="digital-card"
      className="relative scroll-mt-24 border-b border-[#111216]/8 bg-gradient-to-b from-[#FFFFFF] via-[#F5F8FF] to-[#EEF3FF] py-20 sm:py-28"
    >
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl"
        >
          <p className="font-mono text-xs font-semibold tracking-wider text-[#3B66F5] uppercase">
            Digital ID Studio · 3D &amp; Print Export
          </p>
          <h2
            className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-[#111216] sm:text-5xl"
            style={{ textWrap: "balance" }}
          >
            Create your Bhopal 2027 conference badge
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#111216]/75 sm:text-base">
            Upload your portrait photo, pick from three badge editions, inspect
            it in interactive 3D with the Ignite lanyard, and download a crisp
            PNG.
          </p>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* Left: Crisp White Single-Elevation Studio Form */}
          <div className="rounded-[28px] border border-[#111216]/8 bg-white p-4 min-[375px]:p-6 shadow-[0_24px_60px_-24px_rgba(23,37,84,0.12)] sm:p-8 lg:col-span-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleDownloadPng();
              }}
              noValidate
              className="space-y-6"
            >
              {/* Role Selection */}
              <fieldset>
                <legend className="font-mono text-xs font-bold tracking-wider text-[#111216] uppercase">
                  Role
                </legend>
                <div className="mt-2.5 grid grid-cols-3 gap-1.5 min-[375px]:gap-2 rounded-full bg-[#EEF3FF] p-1">
                  {CARD_ROLES.map((roleOption) => {
                    const isActive = form.role === roleOption.id;
                    return (
                      <button
                        key={roleOption.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() =>
                          updateField("role", roleOption.id as CardRole)
                        }
                        className={`min-h-[40px] rounded-full px-1.5 min-[375px]:px-3 py-2 text-[11px] min-[375px]:text-xs font-bold tracking-wide transition-all whitespace-nowrap ${
                          isActive
                            ? "bg-[#111216] text-white shadow-sm"
                            : "text-[#111216]/75 hover:text-[#3B66F5]"
                        }`}
                      >
                        {roleOption.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Badge Design Selection */}
              <fieldset>
                <legend className="font-mono text-xs font-bold tracking-wider text-[#111216] uppercase">
                  Badge Design
                </legend>
                <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {BADGE_TEMPLATES.map((tpl) => {
                    const isActive = activeTemplate === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => updateField("badgeTemplate", tpl.id)}
                        className={`relative flex min-h-[60px] flex-col justify-center rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                          isActive
                            ? "border-[#3B66F5] bg-[#EEF3FF] text-[#111216]"
                            : "border-[#111216]/10 bg-[#FAFBFD] text-[#111216]/75 hover:border-[#3B66F5]/45"
                        }`}
                      >
                        <span
                          className={`text-xs font-bold sm:whitespace-nowrap ${
                            isActive ? "text-[#3B66F5]" : "text-[#111216]"
                          }`}
                        >
                          {tpl.label}
                        </span>
                        <span className="mt-0.5 text-[11px] leading-tight text-[#111216]/65">
                          {tpl.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Full Name */}
              <div>
                <label
                  htmlFor="card-name"
                  className="block font-mono text-xs font-bold tracking-wider text-[#111216] uppercase"
                >
                  Full Name <span>*</span>
                </label>
                <input
                  id="card-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  maxLength={48}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "card-name-error" : undefined}
                  className="mt-2 block w-full rounded-2xl border border-[#111216]/12 bg-[#F8FAFF] px-4 py-3 text-sm font-medium text-[#111216] placeholder-[#64748B] transition-colors focus:border-[#3B66F5] focus:bg-white focus:outline-none"
                />
                {errors.name && (
                  <p
                    id="card-name-error"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                  >
                    <AlertCircle
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{errors.name}</span>
                  </p>
                )}
              </div>

              {/* Profile Photo Upload */}
              <div>
                <label
                  htmlFor="card-photo-input"
                  className="block font-mono text-xs font-bold tracking-wider text-[#111216] uppercase"
                >
                  Profile Photo <span>*</span>
                </label>

                <input
                  ref={fileInputRef}
                  id="card-photo-input"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handlePhotoSelect}
                  className="sr-only"
                />

                {!form.photoDataUrl ? (
                  <button
                    type="button"
                    onClick={triggerPhotoPicker}
                    aria-describedby={
                      errors.photo ? "card-photo-error" : "card-photo-help"
                    }
                    className={`mt-2 flex w-full flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-6 text-center transition-colors ${
                      errors.photo
                        ? "border-red-600 bg-red-50/40 text-red-900"
                        : "border-[#3B66F5]/40 bg-[#F7F9FF] text-[#111216] hover:border-[#3B66F5] hover:bg-[#EEF3FF]/70"
                    }`}
                  >
                    <Upload
                      className="h-5 w-5 text-[#3B66F5]"
                      aria-hidden="true"
                    />
                    <span className="mt-2 text-sm font-bold text-[#111216]">
                      {isReadingPhoto
                        ? "Loading portrait..."
                        : "Upload Profile Photo"}
                    </span>
                    <span
                      id="card-photo-help"
                      className="mt-1 text-xs text-[#111216]/65"
                    >
                      JPG, PNG, or WEBP · Max 5 MB · Original photo preserved
                    </span>
                  </button>
                ) : (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#111216]/10 bg-[#F7F9FF] p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={form.photoDataUrl}
                        alt="Uploaded participant portrait preview"
                        className="h-14 w-14 shrink-0 rounded-full border border-[#3B66F5]/30 object-cover object-center"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#111216]">
                          {form.photoName || "Uploaded photo"}
                        </p>
                        <p className="text-xs text-[#111216]/65">
                          Synced to 3D badge &amp; PNG export
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={triggerPhotoPicker}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#3B66F5] shadow-sm transition-colors hover:bg-[#3B66F5] hover:text-white whitespace-nowrap"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Replace Photo</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        aria-label="Remove uploaded photo"
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full bg-white text-[#111216]/70 shadow-sm transition-colors hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {errors.photo && (
                  <p
                    id="card-photo-error"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                  >
                    <AlertCircle
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{errors.photo}</span>
                  </p>
                )}
              </div>

              {/* Optional Social Handles */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="card-linkedin"
                    className="block font-mono text-xs font-bold tracking-wider text-[#111216] uppercase"
                  >
                    LinkedIn URL{" "}
                    <span className="font-normal text-[#111216]/55">
                      (Optional)
                    </span>
                  </label>
                  <input
                    id="card-linkedin"
                    type="url"
                    value={form.linkedinUrl}
                    onChange={(e) => updateField("linkedinUrl", e.target.value)}
                    placeholder="linkedin.com/in/handle"
                    aria-invalid={Boolean(errors.linkedinUrl)}
                    aria-describedby={
                      errors.linkedinUrl ? "card-linkedin-error" : undefined
                    }
                    className="mt-2 block w-full rounded-2xl border border-[#111216]/12 bg-[#F8FAFF] px-4 py-3 text-sm font-medium text-[#111216] placeholder-[#64748B] transition-colors focus:border-[#3B66F5] focus:bg-white focus:outline-none"
                  />
                  {errors.linkedinUrl && (
                    <p
                      id="card-linkedin-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                    >
                      <AlertCircle
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{errors.linkedinUrl}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="card-instagram"
                    className="block font-mono text-xs font-bold tracking-wider text-[#111216] uppercase"
                  >
                    Instagram{" "}
                    <span className="font-normal text-[#111216]/55">
                      (Optional)
                    </span>
                  </label>
                  <input
                    id="card-instagram"
                    type="text"
                    value={form.instagramHandle}
                    onChange={(e) =>
                      updateField("instagramHandle", e.target.value)
                    }
                    placeholder="@your.handle"
                    aria-invalid={Boolean(errors.instagramHandle)}
                    aria-describedby={
                      errors.instagramHandle
                        ? "card-instagram-error"
                        : undefined
                    }
                    className="mt-2 block w-full rounded-2xl border border-[#111216]/12 bg-[#F8FAFF] px-4 py-3 text-sm font-medium text-[#111216] placeholder-[#64748B] transition-colors focus:border-[#3B66F5] focus:bg-white focus:outline-none"
                  />
                  {errors.instagramHandle && (
                    <p
                      id="card-instagram-error"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
                    >
                      <AlertCircle
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{errors.instagramHandle}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <MagneticWrap strength={0.14} className="min-w-[150px] flex-1">
                  <button
                    type="submit"
                    disabled={isDownloading || isReadingPhoto}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#111216] px-6 py-3 text-xs font-bold tracking-wide text-white transition-colors hover:bg-[#3B66F5] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isDownloading ? "Exporting PNG..." : "Download PNG"}
                    </span>
                  </button>
                </MagneticWrap>

                <button
                  type="button"
                  onClick={() => void handleShareCard()}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#111216]/15 bg-white px-5 py-3 text-xs font-bold tracking-wide text-[#111216] transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5] whitespace-nowrap"
                >
                  {shareStatus === "copied" || shareStatus === "shared" ? (
                    <Check
                      className="h-4 w-4 text-emerald-700"
                      aria-hidden="true"
                    />
                  ) : (
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {shareStatus === "copied" ? "Copied" : "Share Card"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset card fields"
                  className="inline-flex min-h-[46px] min-w-[46px] items-center justify-center rounded-full border border-[#111216]/15 bg-white text-[#111216]/75 transition-colors hover:border-[#3B66F5] hover:text-[#3B66F5]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {statusMessage && (
                <p
                  role="status"
                  aria-live="polite"
                  className={`text-xs font-semibold ${
                    downloadStatus === "error" || shareStatus === "error"
                      ? "text-red-700"
                      : "text-emerald-800"
                  }`}
                >
                  {statusMessage}
                </p>
              )}

              <p className="border-t border-[#111216]/8 pt-4 text-xs leading-relaxed text-[#111216]/65">
                Your photograph remains locally in your browser and is never
                modified by AI. Generated badges are community keepsakes and not
                official entry certificates.
              </p>
            </form>
          </div>

          {/* Right: Interactive 3D Lanyard & Flat Print Badge Stage */}
          <div className="flex flex-col items-center lg:col-span-6">
            <div className="w-full max-w-[480px] rounded-[28px] border border-[#111216]/8 bg-gradient-to-b from-[#DCE6FE] via-[#EEF3FF] to-white p-3.5 min-[375px]:p-5 shadow-[0_24px_60px_-24px_rgba(23,37,84,0.14)] sm:p-6">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold tracking-wider text-[#111216]/75 uppercase">
                  Live Badge Preview
                </span>
                <div className="inline-flex items-center gap-1 rounded-full bg-white p-1 shadow-sm">
                  <button
                    type="button"
                    aria-pressed={previewMode === "3d"}
                    onClick={() => setPreviewMode("3d")}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-2.5 min-[375px]:px-3 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                      previewMode === "3d"
                        ? "bg-[#111216] text-white"
                        : "text-[#111216]/70 hover:text-[#111216]"
                    }`}
                  >
                    <Box className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>3D Lanyard</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={previewMode === "flat"}
                    onClick={() => setPreviewMode("flat")}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-2.5 min-[375px]:px-3 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                      previewMode === "flat"
                        ? "bg-[#111216] text-white"
                        : "text-[#111216]/70 hover:text-[#111216]"
                    }`}
                  >
                    <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Flat Print</span>
                  </button>
                </div>
              </div>

              {previewMode === "3d" ? (
                <BadgeScene3D
                  badgeParams={badgeParams}
                  onContextLost={() => setPreviewMode("flat")}
                />
              ) : (
                flatFallbackNode
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
