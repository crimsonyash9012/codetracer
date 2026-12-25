const CODE_FONT = ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"];

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "hsl(var(--brand))",
          deep: "hsl(var(--brand-deep))",
        },
        // Status hues, deepened so the 300/400 steps stay readable on paper.
        emerald: { 300: "#065f46", 400: "#047857" },
        amber: { 300: "#92400e", 400: "#a34a07" },
        yellow: { 400: "#8f5a06" },
        red: { 400: "#b91c1c" },
        blue: { 400: "#1d4ed8" },
        purple: { 400: "#7e22ce" },
        cyan: { 400: "#0e7490" },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      fontFamily: {
        sans: ["Outfit", "system-ui", "sans-serif"],
        // Real code: editor, examples, test output. `mono` is the same face, so <pre> and <code> match.
        code: CODE_FONT,
        mono: CODE_FONT,
        // Typewriter face for the landing, sign-in and onboarding copy only.
        type: ["Libertinus Mono", "Monaspace Neon", "ui-monospace", "Menlo", "Courier New", "monospace"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "glow-pulse": {
          "0%, 100%": { boxShadow: "0 0 30px -5px hsl(var(--primary) / 0.1)" },
          "50%": { boxShadow: "0 0 50px -5px hsl(var(--primary) / 0.25)" },
        },
        "color-cycle": {
          "0%, 100%": { backgroundColor: "hsl(var(--muted))" },
          "33%": { backgroundColor: "hsl(217 91% 85%)" },
          "66%": { backgroundColor: "hsl(152 76% 85%)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-up": "fade-up 0.6s ease-out both",
        "glow-pulse": "glow-pulse 3s ease-in-out infinite",
        "color-cycle": "color-cycle 4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
}
