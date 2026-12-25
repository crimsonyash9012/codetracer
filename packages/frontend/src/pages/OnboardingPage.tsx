import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api, API_BASE_URL } from '../lib/api-client';
import { Chevrons } from '../components/effects/Chevrons';
import { CodeField } from '../components/effects/CodeField';
import {
  Dices,
  Eye,
  Square,
  SmilePlus,
  Radio,
  Antenna,
  Layers,
  Palette,
  Check,
  X,
  Loader2,
} from 'lucide-react';

// ─── Bottts option sets ────────────────────────────────────────────────────────
const EYES_OPTIONS = [
  'bulging',
  'dizzy',
  'eva',
  'frame1',
  'frame2',
  'glow',
  'happy',
  'hearts',
  'robocop',
  'round',
  'roundFrame01',
  'roundFrame02',
  'sensor',
  'shade01',
] as const;
const FACE_OPTIONS = [
  'round01',
  'round02',
  'square01',
  'square02',
  'square03',
  'square04',
] as const;
const MOUTH_OPTIONS = [
  'bite',
  'diagram',
  'grill01',
  'grill02',
  'grill03',
  'smile01',
  'smile02',
  'square01',
  'square02',
] as const;
const SIDES_OPTIONS = [
  'antenna01',
  'antenna02',
  'cables01',
  'cables02',
  'round',
  'square',
  'squareAssymetric',
] as const;
const TOP_OPTIONS = [
  'antenna',
  'antennaCrooked',
  'bulb01',
  'glowingBulb01',
  'glowingBulb02',
  'horns',
  'lights',
  'pyramid',
  'radar',
] as const;
const TEXTURE_OPTIONS = [
  'camo01',
  'camo02',
  'circuits',
  'dirty01',
  'dirty02',
  'dots',
  'grunge01',
  'grunge02',
] as const;
const BASE_COLORS = [
  '00acc1',
  '1e88e5',
  '5e35b1',
  '7cb342',
  '8e24aa',
  '039be5',
  '43a047',
  '00897b',
  '3949ab',
  'd81b60',
  'e53935',
  'f4511e',
  'fb8c00',
  'ffb300',
] as const;

type EyesOption = typeof EYES_OPTIONS[number];
type FaceOption = typeof FACE_OPTIONS[number];
type MouthOption = typeof MOUTH_OPTIONS[number];
type SidesOption = typeof SIDES_OPTIONS[number];
type TopOption = typeof TOP_OPTIONS[number];
type TextureOption = typeof TEXTURE_OPTIONS[number];

function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function randomSeed() {
  return Math.random().toString(36).substring(2, 15);
}

// ─── Types for each button config ────────────────────────────────────────────
type RandomBtn = {
  id: string;
  label: string;
  desc: string;
  icon: React.ReactNode;
  action: () => void;
};

/**
 * Onboarding page - username and avatar setup.
 */
export function OnboardingPage() {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');

  // Bottts state
  const [seed, setSeed] = useState(randomSeed);
  const [eyes, setEyes] = useState<EyesOption>(randomFrom(EYES_OPTIONS));
  const [face, setFace] = useState<FaceOption>(randomFrom(FACE_OPTIONS));
  const [mouth, setMouth] = useState<MouthOption>(randomFrom(MOUTH_OPTIONS));
  const [sides, setSides] = useState<SidesOption>(randomFrom(SIDES_OPTIONS));
  const [top, setTop] = useState<TopOption>(randomFrom(TOP_OPTIONS));
  const [texture, setTexture] = useState<TextureOption>(randomFrom(TEXTURE_OPTIONS));
  const [baseColor, setBaseColor] = useState<string>(randomFrom(BASE_COLORS));

  const [avatarSvg, setAvatarSvg] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken'
  >('idle');
  const [submitting, setSubmitting] = useState(false);

  const checkTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  // Fetch avatar whenever any param changes
  useEffect(() => {
    const params = new URLSearchParams({ seed, eyes, face, mouth, sides, top, texture, baseColor });
    fetch(`${API_BASE_URL}/api/avatar?${params}`)
      .then((res) => res.text())
      .then((svg) => setAvatarSvg(svg))
      .catch((err) => console.error('Failed to fetch avatar:', err));
  }, [seed, eyes, face, mouth, sides, top, texture, baseColor]);

  // ── Randomise helpers ────────────────────────────────────────────────────────
  const randomizeAll = () => {
    setSeed(randomSeed());
    setEyes(randomFrom(EYES_OPTIONS));
    setFace(randomFrom(FACE_OPTIONS));
    setMouth(randomFrom(MOUTH_OPTIONS));
    setSides(randomFrom(SIDES_OPTIONS));
    setTop(randomFrom(TOP_OPTIONS));
    setTexture(randomFrom(TEXTURE_OPTIONS));
    setBaseColor(randomFrom(BASE_COLORS));
  };

  const buttons: RandomBtn[] = [
    {
      id: 'btn-randomize-all',
      label: 'All',
      desc: 'Randomize everything',
      icon: <Dices className="h-5 w-5" />,
      action: randomizeAll,
    },
    {
      id: 'btn-randomize-eyes',
      label: 'Eyes',
      desc: 'Randomize eyes',
      icon: <Eye className="h-5 w-5" />,
      action: () => setEyes(randomFrom(EYES_OPTIONS)),
    },
    {
      id: 'btn-randomize-face',
      label: 'Face',
      desc: 'Randomize face shape',
      icon: <Square className="h-5 w-5" />,
      action: () => setFace(randomFrom(FACE_OPTIONS)),
    },
    {
      id: 'btn-randomize-mouth',
      label: 'Mouth',
      desc: 'Randomize mouth',
      icon: <SmilePlus className="h-5 w-5" />,
      action: () => setMouth(randomFrom(MOUTH_OPTIONS)),
    },
    {
      id: 'btn-randomize-sides',
      label: 'Sides',
      desc: 'Randomize side accessories',
      icon: <Radio className="h-5 w-5" />,
      action: () => setSides(randomFrom(SIDES_OPTIONS)),
    },
    {
      id: 'btn-randomize-top',
      label: 'Top',
      desc: 'Randomize top attachment',
      icon: <Antenna className="h-5 w-5" />,
      action: () => setTop(randomFrom(TOP_OPTIONS)),
    },
    {
      id: 'btn-randomize-texture',
      label: 'Skin',
      desc: 'Randomize body texture',
      icon: <Layers className="h-5 w-5" />,
      action: () => setTexture(randomFrom(TEXTURE_OPTIONS)),
    },
    {
      id: 'btn-randomize-color',
      label: 'Color',
      desc: 'Randomize base color',
      icon: <Palette className="h-5 w-5" />,
      action: () => setBaseColor(randomFrom(BASE_COLORS)),
    },
  ];

  // ── Username check ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!username) {
      setUsernameStatus('idle');
      return;
    }
    const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
    if (!usernameRegex.test(username)) {
      setUsernameStatus('idle');
      return;
    }

    setUsernameStatus('checking');
    if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);

    checkTimeoutRef.current = setTimeout(async () => {
      try {
        const data = await api.get<{ available: boolean }>(`/api/users/check-username?username=${encodeURIComponent(username)}`);
        setUsernameStatus(data.available ? 'available' : 'taken');
      } catch {
        setUsernameStatus('idle');
      }
    }, 300);

    return () => {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
    };
  }, [username]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (usernameStatus !== 'available' || !name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await api.post('/api/users', {
        name: name.trim(),
        username,
        avatarSvg,
      });

      // Refresh user session
      await refreshUser();
      navigate('/problems');
    } catch (error) {
      alert('Failed to create profile');
      setSubmitting(false);
    }
  };

  const isValid = usernameStatus === 'available' && name.trim().length > 0;

  const usernameMalformed = username !== '' && !/^[a-zA-Z0-9_]{3,20}$/.test(username);
  const usernameError = usernameStatus === 'taken';

  const inputClass =
    'h-12 w-full rounded-md border border-border bg-card px-4 font-type text-foreground transition-colors focus:border-primary focus:outline-none';

  return (
    <main className="relative flex min-h-[calc(100svh-3.5rem-1px)] items-center overflow-hidden bg-brand px-4 py-10 md:px-8 lg:py-6">
      <Chevrons />
      <CodeField color="#fff6ee" maxOpacity={1} />

      <div className="relative grid w-full items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] lg:gap-12">
        <div className="text-primary-foreground">
          <h1 className="display text-[clamp(2.8rem,min(6.2vw,14svh),8rem)]">
            <span data-code-avoid className="block w-fit">Welcome to</span>
            <span data-code-avoid className="block w-fit">codetracer</span>
          </h1>
          <p data-code-avoid className="mt-5 w-fit max-w-[24rem] text-pretty font-type text-[1.02rem] leading-relaxed">
            Set up your profile to get started. Build a bot, pick a name, and go solve something.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          data-code-avoid
          className="w-full max-w-[32rem] rounded-md bg-background p-5 text-foreground sm:p-7 lg:justify-self-end"
        >
          {/* Avatar preview and controls */}
          <fieldset>
            <legend className="label-dot mb-4 text-primary">Customize your bot</legend>
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div
                className="h-32 w-32 shrink-0 overflow-hidden rounded-full bg-muted [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: avatarSvg }}
              />
              {/* 1px gaps over a border-coloured backing draw the hairlines */}
              <div className="grid w-full grid-cols-4 gap-px overflow-hidden rounded-md border border-border bg-border">
                {buttons.map((btn) => (
                  <button
                    key={btn.id}
                    id={btn.id}
                    type="button"
                    onClick={btn.action}
                    title={btn.desc}
                    className="flex h-16 flex-col items-center justify-center gap-1.5 bg-background text-primary transition-colors hover:bg-brand hover:text-primary-foreground focus-visible:-outline-offset-2"
                  >
                    {btn.icon}
                    <span className="label-dot !text-[0.8rem] !leading-none !tracking-normal">{btn.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </fieldset>

          <div className="mt-6">
            <label htmlFor="name" className="label-dot mb-2 block text-muted-foreground">
              Name
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              className={inputClass}
              required
            />
          </div>

          <div className="mt-5">
            <label htmlFor="username" className="label-dot mb-2 block text-muted-foreground">
              Username
            </label>
            <div className="relative">
              <input
                type="text"
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                aria-describedby="username-hint"
                aria-invalid={usernameError || usernameMalformed}
                className={`${inputClass} pr-11`}
                required
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {usernameStatus === 'checking' && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />}
                {usernameStatus === 'available' && <Check className="h-5 w-5 text-emerald-400" />}
                {usernameStatus === 'taken' && <X className="h-5 w-5 text-destructive" />}
              </div>
            </div>
            {/* Always present, so the panel doesn't jump as the status changes */}
            <p
              id="username-hint"
              aria-live="polite"
              className={`mt-2 font-type text-sm leading-snug ${
                usernameError || usernameMalformed ? 'text-destructive' : 'text-muted-foreground'
              }`}
            >
              {usernameError ? 'Username is already taken' : '3-20 letters, numbers or underscores'}
            </p>
          </div>

          <button
            id="btn-complete-setup"
            type="submit"
            disabled={!isValid || submitting}
            className="btn-pill mt-6 w-full !border-transparent bg-primary text-primary-foreground hover:bg-foreground disabled:cursor-not-allowed disabled:bg-accent disabled:text-muted-foreground"
          >
            {submitting ? 'Setting up...' : 'Complete setup'}
          </button>
        </form>
      </div>
    </main>
  );
}
