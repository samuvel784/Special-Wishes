import { Upload, Music } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { toast } from 'sonner';
import { supabase } from '@/lib/supabaseClient';
import type { User } from '@supabase/supabase-js';
import { Occasion, occasions } from '@/types/greeting';

import { AdRailsLayout } from '@/components/ads/AdLayouts';
import { AdSlot } from '@/components/ads/AdSlot';

import { getPreferredAnimation, isAnimationAllowedForOccasion, normalizeAnimationId } from '@/components/animations/animationRegistry';
import type { AnimationId } from '@/components/animations/animationTypes';
import {
  normalizeAnimationConfig,
  serializeAnimationConfig,
  type AnimationConfig,
  type IntensityId,
  type SpeedId,
} from '@/components/animations/animationConfig';
import type { EffectId } from '@/components/animations/effects/effectRegistry';
import type { ThemeId } from '@/components/animations/themes';
import { loadReplyContext, recordReplyEvent } from '@/lib/replyApi';
import { fetchCreationQuota, describeNextSource, type CreationQuota } from '@/lib/quota';
import { GREETING_EDIT_COLUMNS, CreateGreetingError, createGreeting, newIdempotencyKey, setGreetingAnimationConfig, setGreetingPassword } from '@/lib/greetingApi';
import { copyText } from '@/lib/clipboard';

import { FormHeader } from './create-greeting/FormHeader';
import { TitleSection } from './create-greeting/TitleSection';
import { NamesSection } from './create-greeting/NamesSection';
import { MessagesSection } from './create-greeting/MessagesSection';
import { AnimationSection } from './create-greeting/AnimationSection';
import { ImagesSection } from './create-greeting/ImagesSection';
import { MusicSection } from './create-greeting/MusicSection';
import { ExpirySection } from './create-greeting/ExpirySection';
import { PasswordSection } from './create-greeting/PasswordSection';
import { SubmitSection } from './create-greeting/SubmitSection';
import { FormFooter } from './create-greeting/FormFooter';
import { SuccessScreen } from './create-greeting/SuccessScreen';
import { TokenWarningScreen } from './create-greeting/TokenWarningScreen';
import type { GreetingFormData } from './create-greeting/types';
import { partitionImageFiles, readImagePreviews, validateMusicFile } from './create-greeting/media';
import { buildShareUrls, generateShortCode } from './create-greeting/share';

interface CreateGreetingFormProps {
  occasion?: Occasion;
  onBack: () => void;
  greetingId?: string;
  /** Set when this greeting answers another one (Send a Greeting Back). Only the PUBLIC share code is passed. */
  replyTo?: { code: string };
}

// UX pre-check only. The real price is a server-side setting enforced inside create_greeting().
const GREETING_CREATE_COST_HINT = 100;

const CreateGreetingForm = ({ occasion, onBack, greetingId, replyTo }: CreateGreetingFormProps) => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loadingGreeting, setLoadingGreeting] = useState(false);
  const [currentOccasion, setCurrentOccasion] = useState<Occasion | undefined>(occasion);
  const [showTokenWarning, setShowTokenWarning] = useState(false);
  const [formData, setFormData] = useState<GreetingFormData>({
    title: occasion ? `Happy ${occasion.name}!` : '',
    recipientName: '',
    senderName: '',
    password: '',
  });

  const [messages, setMessages] = useState<string[]>(['']);
  const [images, setImages] = useState<File[]>([]);
  const [imagePreview, setImagePreview] = useState<string[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [musicFile, setMusicFile] = useState<File | null>(null);
  const [existingMusicUrl, setExistingMusicUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<Date | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // Celebration animation. initialAnimationId lets edit-mode send the field only when it actually changed.
  const [animationId, setAnimationId] = useState<AnimationId | null>(null);
  const [initialAnimationId, setInitialAnimationId] = useState<AnimationId | null>(null);
  // Ambient effect + theme + speed + intensity, combined with the scene above when saving.
  const [animationExtras, setAnimationExtras] = useState<{
    effect: EffectId;
    theme: ThemeId;
    speed: SpeedId;
    intensity: IntensityId;
  }>({ effect: 'none', theme: 'classic', speed: 'normal', intensity: 'balanced' });
  // The password itself is never readable by the browser; the owner only sees whether one is set.
  const [quota, setQuota] = useState<CreationQuota | null>(null);
  const [hasExistingPassword, setHasExistingPassword] = useState(false);
  const [removePassword, setRemovePassword] = useState(false);


  // Authenticate user on mount
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  // What will pay for a NEW greeting (display only; create_greeting decides again, atomically).
  useEffect(() => {
    if (greetingId || !user) return;
    let live = true;
    void fetchCreationQuota().then((q) => { if (live) setQuota(q); });
    return () => { live = false; };
  }, [greetingId, user]);

  // Send a Greeting Back: pre-fill ONLY what the recipient already saw on the greeting (the sender's name), once, and
  // report that the flow was started. The relation itself is validated by the database, never trusted from here.
  useEffect(() => {
    if (!replyTo || greetingId) return;
    const ctx = loadReplyContext(replyTo.code);
    if (ctx?.senderName) setFormData((prev) => (prev.recipientName ? prev : { ...prev, recipientName: ctx.senderName as string }));
    recordReplyEvent('started', replyTo.code);
  }, [replyTo, greetingId]);

  // New greeting: start from the animation chosen in the gallery (if it suits this occasion).
  useEffect(() => {
    if (greetingId) return;
    const preferred = getPreferredAnimation();
    if (preferred && isAnimationAllowedForOccasion(preferred, occasion?.id)) setAnimationId(preferred);
  }, [greetingId, occasion?.id]);

  // The Christmas tree is Christmas-only: drop it if the occasion does not allow it.
  useEffect(() => {
    if (animationId && currentOccasion && !isAnimationAllowedForOccasion(animationId, currentOccasion.id)) setAnimationId(null);
  }, [animationId, currentOccasion]);

  // Load existing greeting when editing
  useEffect(() => {
    if (!greetingId) return;

    const loadGreeting = async () => {
      setLoadingGreeting(true);
      try {
        const { data, error } = await supabase
          .from("greetings")
          .select(GREETING_EDIT_COLUMNS)
          .eq("id", greetingId)
          .single();

        if (error) throw error;

        if (data) {
          setIsEditing(true);
          setFormData({
            title: data.title || '',
            recipientName: data.recipient_name || '',
            senderName: data.sender_name || '',
            password: '',
          });

          setMessages(data.messages || ['']);
          setHasExistingPassword(!!data.has_password);

          // Legacy greetings have no animation_id: stays null (previous design).
          const savedAnimation = normalizeAnimationId(data.animation_id);
          setAnimationId(savedAnimation);
          setInitialAnimationId(savedAnimation);

          const savedConfig = normalizeAnimationConfig(data.animation_config, savedAnimation);
          setAnimationExtras({
            effect: savedConfig.effect,
            theme: savedConfig.theme,
            speed: savedConfig.speed,
            intensity: savedConfig.intensity,
          });
          
          if (data.images && data.images.length > 0) {
            setExistingImages(data.images);
            setImagePreview(data.images);
          }

          if (data.music_url) {
            setExistingMusicUrl(data.music_url);
          }

          if (data.expires_at) {
            setExpiresAt(new Date(data.expires_at));
          }

          // Find the occasion
          const occ = occasions.find(o => o.id === data.occasion);
          if (occ) {
            setCurrentOccasion(occ);
          }
        }
      } catch (error) {
        console.error("Error loading greeting:", error);
        toast.error("Failed to load greeting");
        navigate("/dashboard");
      } finally {
        setLoadingGreeting(false);
      }
    };

    loadGreeting();
  }, [greetingId, navigate]);

  // ===== IMAGE HANDLERS =====
const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  const files = e.target.files;
  if (!files) return;

  const { valid, errors } = partitionImageFiles(files, images.length + existingImages.length);
  errors.forEach((message) => toast.error(message));

  if (valid.length === 0) {
    e.target.value = ''; // allow re-selecting the same file
    return;
  }

  setImages(prev => [...prev, ...valid]);
  readImagePreviews(valid)
    .then((previews) => setImagePreview(prev => [...prev, ...previews]))
    .catch(() => toast.error('Could not preview one of the selected images.'));

  // Reset input so same file can be selected again
  e.target.value = '';
};

  const removeImage = (index: number) => {
    const totalNewImages = images.length;
    const totalExistingImages = existingImages.length;
    
    if (index < totalExistingImages) {
      // Removing an existing image
      setExistingImages(prev => prev.filter((_, i) => i !== index));
      setImagePreview(prev => prev.filter((_, i) => i !== index));
    } else {
      // Removing a new image (adjust index for existing images offset)
      const newImageIndex = index - totalExistingImages;
      setImages(prev => prev.filter((_, i) => i !== newImageIndex));
      setImagePreview(prev => prev.filter((_, i) => i !== index));
    }
  };

  // ===== MUSIC HANDLERS =====
  const handleMusicUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const error = validateMusicFile(file);
    if (error) {
      toast.error(error);
      return;
    }

    setMusicFile(file);
    toast.success('Music file added!');
  };

  const removeMusicFile = () => setMusicFile(null);

  // ===== MESSAGE HANDLERS =====
  const addMessage = () => {
    if (messages.length >= 5) {
      toast.error('Maximum 5 message boxes allowed');
      return;
    }
    setMessages(prev => [...prev, '']);
  };

  const removeMessage = (index: number) => {
    if (messages.length <= 1) {
      toast.error('At least one message is required');
      return;
    }
    setMessages(prev => prev.filter((_, i) => i !== index));
  };

  const updateMessage = (index: number, value: string) => {
    setMessages(prev => prev.map((m, i) => (i === index ? value : m)));
  };

  // ===== SUBMIT HANDLER =====
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // ===== VALIDATIONS =====
    if (!expiresAt) {
      toast.error('Please select an expiry date');
      return;
    }

    if (images.length === 0 && existingImages.length === 0) {
      toast.error('Please upload at least one image');
      return;
    }

    if (!formData.recipientName || !formData.senderName) {
      toast.error('Please fill in all required fields');
      return;
    }

    const filteredMessages = messages.filter(msg => msg.trim() !== '');
    if (filteredMessages.length === 0) {
      toast.error('Please add at least one message');
      return;
    }

    if (!user) {
      toast.error('Please sign in to create a greeting');
      navigate('/google-auth');
      return;
    }

    setIsSubmitting(true);
    // Files uploaded while editing, removed again if the database update fails (no orphaned storage objects).
    const editUploads: { bucket: string; path: string }[] = [];

    try {
      // ===== EDIT MODE =====
      if (isEditing && greetingId) {
        // Upload new images if any
        const uploadedImageUrls: string[] = [...existingImages];
        for (const file of images) {
          // The storage policy only allows writes under <auth.uid()>/..., so use the signed-in user's id.
          const filePath = `${user.id}/${greetingId}/${crypto.randomUUID()}-${file.name}`;
          const { error } = await supabase.storage.from("greeting-images").upload(filePath, file);
          if (error) throw error;
          editUploads.push({ bucket: "greeting-images", path: filePath });
          const { data } = supabase.storage.from("greeting-images").getPublicUrl(filePath);
          uploadedImageUrls.push(data.publicUrl);
        }

        // Upload new music if any
        let musicUrl = existingMusicUrl;
        if (musicFile) {
          const musicPath = `${user.id}/${greetingId}/${crypto.randomUUID()}-${musicFile.name}`;
          const { error } = await supabase.storage.from("greeting-music").upload(musicPath, musicFile);
          if (error) throw error;
          editUploads.push({ bucket: "greeting-music", path: musicPath });
          const { data } = supabase.storage.from("greeting-music").getPublicUrl(musicPath);
          musicUrl = data.publicUrl;
        }

        // Update database
        const { error: dbError } = await supabase
          .from("greetings")
          .update({
            title: formData.title,
            recipient_name: formData.recipientName,
            sender_name: formData.senderName,
            messages: filteredMessages,
            images: uploadedImageUrls,
            music_url: musicUrl,
            expires_at: expiresAt.toISOString(),
            // Only send animation_id when it changed (keeps saves working before the DB migration is applied).
            ...(animationId !== initialAnimationId ? { animation_id: animationId } : {}),
            updated_at: new Date().toISOString(),
          })
          .eq("id", greetingId);

        if (dbError) throw dbError;

        // Password changes go through the server (bcrypt hashing); blank = keep the current one.
        if (removePassword) {
          await setGreetingPassword(greetingId, null);
        } else if (formData.password.trim()) {
          await setGreetingPassword(greetingId, formData.password.trim());
        }

        // Scene + ambient effect + theme + speed + intensity (cosmetic: never fail the save over it).
        try {
          await setGreetingAnimationConfig(
            greetingId,
            serializeAnimationConfig({ scene: animationId, ...animationExtras }),
          );
        } catch {
          /* greeting itself is saved; the animation choices can be re-applied later */
        }

        toast.success("Greeting updated successfully!");
        navigate("/dashboard");
        return;
      }

      // ===== CREATE MODE =====
      // Friendly pre-check only. The database decides what pays (free daily -> plan -> tokens) and validates, saves
      // and consumes in ONE transaction, so a failed upload or save can never use up an allowance or tokens.
      const freshQuota = await fetchCreationQuota();
      if (freshQuota) {
        setQuota(freshQuota);
        if (!freshQuota.can_create) {
          setShowTokenWarning(true);
          setIsSubmitting(false);
          return;
        }
      } else {
        // Quota function unavailable (e.g. migration not applied yet): fall back to the old token check.
        const { data: profile, error: profileError } = await supabase.from('profiles').select('tokens').eq('id', user.id).maybeSingle();
        if (profileError) throw profileError;
        if ((profile?.tokens ?? 0) < GREETING_CREATE_COST_HINT) {
          setShowTokenWarning(true);
          setIsSubmitting(false);
          return;
        }
      }

      const baseUrl =
        import.meta.env.PROD && import.meta.env.VITE_APP_URL
          ? import.meta.env.VITE_APP_URL
          : window.location.origin;

      // ===== UPLOAD MEDIA (nothing is charged yet) =====
      // Media lives under <auth.uid()>/... so the storage policy can prove ownership.
      const uploadFolder = `${user.id}/${generateShortCode()}`;
      const uploaded: { bucket: string; path: string }[] = [];
      const cleanupUploads = async () => {
        // Best effort: do not leave orphaned files behind when the save fails.
        for (const u of uploaded) {
          try { await supabase.storage.from(u.bucket).remove([u.path]); } catch { /* ignore */ }
        }
      };

      try {
        const uploadedImageUrls: string[] = [];
        for (const file of images) {
          const filePath = `${uploadFolder}/${crypto.randomUUID()}-${file.name}`;
          const { error } = await supabase.storage.from("greeting-images").upload(filePath, file);
          if (error) throw error;
          uploaded.push({ bucket: "greeting-images", path: filePath });
          uploadedImageUrls.push(supabase.storage.from("greeting-images").getPublicUrl(filePath).data.publicUrl);
        }

        let musicUrl: string | null = null;
        if (musicFile) {
          const musicPath = `${uploadFolder}/${crypto.randomUUID()}-${musicFile.name}`;
          const { error } = await supabase.storage.from("greeting-music").upload(musicPath, musicFile);
          if (error) throw error;
          uploaded.push({ bucket: "greeting-music", path: musicPath });
          musicUrl = supabase.storage.from("greeting-music").getPublicUrl(musicPath).data.publicUrl;
        }

        // ===== ATOMIC SAVE + CHARGE =====
        const idempotencyKey = newIdempotencyKey();
        let created: { id: string; short_code: string; balance: number } | null = null;
        let shareLink = '';
        // A short-code collision is rejected BEFORE any charge, so retrying with a new code is safe.
        for (let attempt = 0; attempt < 5 && !created; attempt++) {
          const shortCode = generateShortCode();
          shareLink = `${baseUrl}/g/${shortCode}`;
          try {
            created = await createGreeting(
              {
                short_code: shortCode,
                occasion: currentOccasion?.id,
                title: formData.title,
                recipient_name: formData.recipientName,
                sender_name: formData.senderName,
                messages: filteredMessages,
                images: uploadedImageUrls,
                music_url: musicUrl,
                expires_at: expiresAt.toISOString(),
                share_link: shareLink,
                animation_id: animationId,
                ...(replyTo ? { reply_to: replyTo.code } : {}),
              },
              formData.password.trim() || null,
              idempotencyKey,
            );
          } catch (err) {
            if (err instanceof CreateGreetingError && err.code === 'short_code_taken') continue;
            throw err;
          }
        }
        if (!created) throw new CreateGreetingError('short_code_taken');

        // Persist the full three-layer selection. Cosmetic, so a failure never breaks creation.
        try {
          await setGreetingAnimationConfig(
            created.id,
            serializeAnimationConfig({ scene: animationId, ...animationExtras }),
          );
        } catch {
          /* keep the greeting even if the animation preferences could not be stored */
        }

        setGeneratedLink(`${baseUrl}/g/${created.short_code}`);
        toast.success("Greeting created successfully!");
      } catch (err) {
        await cleanupUploads();
        throw err;
      }

    } catch (error) {
      // A failed edit must not leave the just-uploaded files behind.
      for (const u of editUploads) {
        try { await supabase.storage.from(u.bucket).remove([u.path]); } catch { /* best effort */ }
      }
      console.error("Error creating greeting:", error);
      if (error instanceof CreateGreetingError && error.code === 'insufficient_tokens') {
        setShowTokenWarning(true);
      } else if (error instanceof CreateGreetingError && error.code === 'invalid_expiry') {
        toast.error("Please choose an expiry date in the future.");
      } else if (error instanceof CreateGreetingError && error.code === 'invalid_password') {
        toast.error("That password is too long. Please use 100 characters or fewer.");
      } else if (error instanceof CreateGreetingError && error.code === 'invalid_messages') {
        toast.error("Each message must be between 1 and 500 characters, with at most 5 messages.");
      } else if (error instanceof CreateGreetingError && error.code === 'invalid_images') {
        toast.error("One of the images was not accepted. Please use up to 5 images and try again.");
      } else if (error instanceof CreateGreetingError && error.code === 'invalid_text_fields') {
        toast.error("Please check the title and both names (up to 100 characters each).");
      } else if (isEditing) {
        // The content update and the password/animation updates are separate calls, so do not claim
        // that nothing changed. This only appears when a save genuinely failed.
        toast.error("Some changes could not be saved. Please review the fields and try again.");
      } else {
        // Creation is atomic: a failure means nothing was saved and nothing was charged.
        toast.error("Failed to create greeting. You were not charged. Please try again.");
      }
      setIsSubmitting(false);
    }
  };

  // ===== SHARE HANDLERS =====
  const handleCopyLink = async () => {
    if (!generatedLink) return;

    const ok = await copyText(generatedLink);
    if (!ok) {
      toast.error("Failed to copy link");
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Link copied to clipboard!");
  };

  const handleNativeShare = async () => {
    if (!generatedLink) return;

    if (!navigator.share) {
      toast.error("Sharing is not supported on this device");
      return;
    }

    try {
      await navigator.share({
        title: "A Special Greeting For You 💌",
        text: `Hey Dear ${formData.recipientName} ❤️\n\nI made something special just for you!\n\nOpen it here:`,
        url: generatedLink,
      });
    } catch (err) {
      console.warn("Share cancelled or failed:", err);
    }
  };

  // Generate share URLs
  const getShareUrls = () => {
    if (!generatedLink) return { whatsapp: '', telegram: '', email: '' };
    return buildShareUrls(generatedLink, formData.recipientName);
  };

  const shareUrls = getShareUrls();

  // ===== SUCCESS SCREEN =====
  if (generatedLink) {
    return (
      <SuccessScreen
        expiresAt={expiresAt}
        generatedLink={generatedLink}
        copied={copied}
        shareUrls={shareUrls}
        handleCopyLink={handleCopyLink}
        handleNativeShare={handleNativeShare}
        onBack={onBack}
        replyToName={replyTo ? (loadReplyContext(replyTo.code)?.senderName ?? 'the sender') : undefined}
      />
    );
  }

  // ===== LOADING STATE =====
  if (loadingGreeting) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading greeting...</p>
        </div>
      </div>
    );
  }

  // ===== TOKEN WARNING MODAL =====
  if (showTokenWarning) {
    return <TokenWarningScreen onBack={onBack} onClose={() => setShowTokenWarning(false)} nextResetAt={quota?.next_reset_at} />;
  }

  // ===== MAIN FORM =====
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 py-4 px-3 sm:py-8 sm:px-4">
      <AdRailsLayout>
      <div className="max-w-2xl mx-auto">
        <FormHeader isEditing={isEditing} currentOccasion={currentOccasion} onBack={onBack} />
        {replyTo && !isEditing && (
          <p className="mb-4 rounded-xl bg-primary/10 px-4 py-3 text-center text-sm font-medium text-foreground" data-testid="reply-banner">
            You&apos;re sending this greeting back{loadReplyContext(replyTo.code)?.senderName ? ` to ${loadReplyContext(replyTo.code)?.senderName}` : ''}. The original greeting is not changed.
          </p>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          <TitleSection formData={formData} setFormData={setFormData} />

          <NamesSection formData={formData} setFormData={setFormData} />

          <MessagesSection messages={messages} addMessage={addMessage} removeMessage={removeMessage} updateMessage={updateMessage} />

          {/* Mid-form 320x50 placement. This replaces the mobile banner on the create form, so the
              same Adsterra unit is only ever loaded once per page. */}
          <AdSlot unitId="formMiddle320x50" className="py-1" />

          <AnimationSection animationId={animationId} setAnimationId={setAnimationId} extras={animationExtras} setExtras={setAnimationExtras} currentOccasion={currentOccasion} />

          <ImagesSection images={images} imagePreview={imagePreview} existingImages={existingImages} handleImageUpload={handleImageUpload} removeImage={removeImage} />

          <MusicSection musicFile={musicFile} handleMusicUpload={handleMusicUpload} removeMusicFile={removeMusicFile} />

          <ExpirySection expiresAt={expiresAt} setExpiresAt={setExpiresAt} />

          <PasswordSection formData={formData} setFormData={setFormData} isEditing={isEditing} hasExistingPassword={hasExistingPassword} removePassword={removePassword} setRemovePassword={setRemovePassword} />

          <SubmitSection isSubmitting={isSubmitting} hint={isEditing ? 'Editing is free. It never uses a creation or tokens.' : describeNextSource(quota)} />

        </form>

        <FormFooter />

      </div>
      </AdRailsLayout>
    </div>
  );
};

export default CreateGreetingForm;