import { cn } from "../../utils/cn";

const AVATAR_TONES = [
  {
    background: "bg-emerald-50 dark:bg-emerald-500/15",
    text: "text-emerald-700 dark:text-emerald-300",
    ring: "ring-emerald-200 dark:ring-emerald-500/30",
  },
  {
    background: "bg-sky-50 dark:bg-sky-500/15",
    text: "text-sky-700 dark:text-sky-300",
    ring: "ring-sky-200 dark:ring-sky-500/30",
  },
  {
    background: "bg-indigo-50 dark:bg-indigo-500/15",
    text: "text-indigo-700 dark:text-indigo-300",
    ring: "ring-indigo-200 dark:ring-indigo-500/30",
  },
  {
    background: "bg-pink-50 dark:bg-pink-500/15",
    text: "text-pink-700 dark:text-pink-300",
    ring: "ring-pink-200 dark:ring-pink-500/30",
  },
  {
    background: "bg-amber-50 dark:bg-amber-500/15",
    text: "text-amber-700 dark:text-orange-400",
    ring: "ring-amber-200 dark:ring-amber-500/30",
  },
  {
    background: "bg-violet-50 dark:bg-violet-500/15",
    text: "text-violet-700 dark:text-violet-300",
    ring: "ring-violet-200 dark:ring-violet-500/30",
  },
];

function getAvatarTone(seed) {
  const safeSeed = String(seed || "lebs");
  let hash = 0;
  for (let i = 0; i < safeSeed.length; i += 1) {
    hash = (hash * 31 + safeSeed.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

function getInitial(name, fallbackUsername) {
  const cleanName = (name || "").trim();
  if (cleanName.length > 0) {
    return cleanName.charAt(0).toLocaleUpperCase("vi");
  }
  const cleanUser = (fallbackUsername || "U").trim();
  return cleanUser.charAt(0).toLocaleUpperCase("vi") || "U";
}

export default function Avatar({
  seed,
  name,
  username,
  bordered = true,
  className = "size-10 text-sm",
}) {
  const tone = getAvatarTone(seed || username || name);

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none",
        bordered && "ring-1",
        tone.background,
        tone.text,
        bordered && tone.ring,
        className
      )}
      aria-hidden
    >
      {getInitial(name, username)}
    </span>
  );
}
