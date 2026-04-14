import {
  Upload,
  Music,
  X,
  Plus,
  Trash2,
  Copy,
  Check,
  ArrowLeft,
  Calendar,
  Lock,
  Send,
  ImageIcon,
  Mail,
  MessageCircle,
  SendHorizontal,
  Sparkles
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabaseClient';
import type { User } from '@supabase/supabase-js';
import { Occasion, GreetingData, occasions } from '@/types/greeting';
import { cn } from '@/lib/utils';

interface CreateGreetingFormProps {
  occasion?: Occasion;
  onBack: () => void;
  greetingId?: string;
}

// ===== HELPER FUNCTIONS (Outside component) =====
const generateShortCode = (): string => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let code = "";
  
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return code;
};

const generateUniqueShortCode = async (): Promise<string> => {
  let attempts = 0;

  while (attempts < 10) {
    const shortCode = generateShortCode();

    const { data } = await supabase
      .from("greetings")
      .select("short_code")
      .eq("short_code", shortCode)
      .maybeSingle();

    if (!data) return shortCode;

    attempts++;
  }

  throw new Error("Failed to generate unique short code");
};

const CreateGreetingForm = ({ occasion, onBack, greetingId }: CreateGreetingFormProps) => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loadingGreeting, setLoadingGreeting] = useState(false);
  const [currentOccasion, setCurrentOccasion] = useState<Occasion | undefined>(occasion);
  const [showTokenWarning, setShowTokenWarning] = useState(false);
  const [formData, setFormData] = useState({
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
  
  // Auto-save states (hidden, no UI indicator)
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Draft storage key
  const DRAFT_KEY = 'greeting-draft';
  
  // Auto-save draft to localStorage (silent, no UI feedback)
  const saveDraft = () => {
    if (isEditing) return;
    try {
      const draft = {
        occasion: currentOccasion,
        formData,
        messages,
        images: imagePreview,
        expiresAt,
        savedAt: new Date().toISOString()
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      setLastSaved(new Date());
    } catch (error) {
      // Silent fail - no user notification
    }
  };
  
  // Load draft from localStorage
  const loadDraft = () => {
    if (isEditing) return;
    const draftStr = localStorage.getItem(DRAFT_KEY);
    if (draftStr) {
      try {
        const draft = JSON.parse(draftStr);
        const savedAt = new Date(draft.savedAt);
        const hoursSince = (Date.now() - savedAt.getTime()) / (1000 * 60 * 60);
        if (hoursSince < 24) {
          setCurrentOccasion(draft.occasion);
          setFormData(draft.formData);
          setMessages(draft.messages);
          setImagePreview(draft.images || []);
          setExpiresAt(draft.expiresAt ? new Date(draft.expiresAt) : undefined);
          setLastSaved(savedAt);
          toast.info('Draft restored from your last session');
        }
      } catch (error) {
        // Silent fail
      }
    }
  };
  
  // Auto-save on form changes (debounced, silent)
  useEffect(() => {
    if (isEditing || !user) return;
    
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }
    
    autoSaveTimeoutRef.current = setTimeout(() => {
      saveDraft();
    }, 3000);
    
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [formData, messages, imagePreview, expiresAt, user, isEditing]);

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

  // Load existing greeting when editing
  useEffect(() => {
    if (!greetingId) return;

    const loadGreeting = async () => {
      setLoadingGreeting(true);
      try {
        const { data, error } = await supabase
          .from("greetings")
          .select("*")
          .eq("id", greetingId)
          .single();

        if (error) throw error;

        if (data) {
          setIsEditing(true);
          setFormData({
            title: data.title || '',
            recipientName: data.recipient_name || '',
            senderName: data.sender_name || '',
            password: data.password || '',
          });

          setMessages(data.messages || ['']);
          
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

  const maxSizeMB = 3; // Max size per image
  const validFiles: File[] = [];

  // Validate each file
  Array.from(files).forEach(file => {
    const sizeMB = file.size / (1024 * 1024); // bytes → MB

    if (sizeMB > maxSizeMB) {
      toast.error(`"${file.name}" exceeds 3MB and will not be uploaded.`);
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error(`"${file.name}" is not a valid image file.`);
      return;
    }

    validFiles.push(file);
  });

  if (validFiles.length === 0) return; // No valid files

  const totalImages = images.length + existingImages.length + validFiles.length;
  if (totalImages > 5) {
    toast.error("Maximum 5 images allowed");
    return;
  }

  // Update state
  setImages(prev => [...prev, ...validFiles]);

  validFiles.forEach(file => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(prev => [...prev, reader.result as string]);
    };
    reader.readAsDataURL(file);
  });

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

    if (!file.type || !file.type.startsWith("audio/")) {
      toast.error("Please upload a valid audio file");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Music file must be less than 10MB');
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

    try {
      // ===== EDIT MODE =====
      if (isEditing && greetingId) {
        // Upload new images if any
        const uploadedImageUrls: string[] = [...existingImages];
        for (const file of images) {
          const filePath = `${greetingId}/${crypto.randomUUID()}-${file.name}`;
          const { error } = await supabase.storage.from("greeting-images").upload(filePath, file);
          if (error) throw error;
          const { data } = supabase.storage.from("greeting-images").getPublicUrl(filePath);
          uploadedImageUrls.push(data.publicUrl);
        }

        // Upload new music if any
        let musicUrl = existingMusicUrl;
        if (musicFile) {
          const musicPath = `${greetingId}/${crypto.randomUUID()}-${musicFile.name}`;
          const { error } = await supabase.storage.from("greeting-music").upload(musicPath, musicFile);
          if (error) throw error;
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
            password: formData.password || null,
            expires_at: expiresAt.toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", greetingId);

        if (dbError) throw dbError;

        toast.success("Greeting updated successfully!");
        navigate("/dashboard");
        return;
      }

      // ===== CREATE MODE =====
      // 🔹 1️⃣ Fetch latest tokens from DB
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('tokens')
        .eq('id', user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      const currentTokens = profile?.tokens ?? 0;

      if (currentTokens < 100) {
        setShowTokenWarning(true);
        setIsSubmitting(false);
        return;
      }

      // 🔹 2️⃣ Deduct tokens securely
      const { data: success, error: deductError } = await supabase.rpc(
        'deduct_tokens_secure',
        {
          p_user_id: user.id,
          p_amount: 100
        }
      );

      if (deductError || !success) {
        toast.error('Token deduction failed.');
        setIsSubmitting(false);
        return;
      }

      // 🔹 3️⃣ Generate unique short code
      const shortCode = await generateUniqueShortCode();

      const baseUrl =
        import.meta.env.PROD && import.meta.env.VITE_APP_URL
          ? import.meta.env.VITE_APP_URL
          : window.location.origin;

      const shareLink = `${baseUrl}/g/${shortCode}`;

      // ===== UPLOAD IMAGES =====
      const uploadedImageUrls: string[] = [];

      for (const file of images) {
        const filePath = `${shortCode}/${crypto.randomUUID()}-${file.name}`;

        const { error } = await supabase.storage
          .from("greeting-images")
          .upload(filePath, file);

        if (error) throw error;

        const { data } = supabase.storage
          .from("greeting-images")
          .getPublicUrl(filePath);

        uploadedImageUrls.push(data.publicUrl);
      }

      // ===== UPLOAD MUSIC =====
      let musicUrl: string | null = null;

      if (musicFile) {
        const musicPath = `${shortCode}/${crypto.randomUUID()}-${musicFile.name}`;

        const { error } = await supabase.storage
          .from("greeting-music")
          .upload(musicPath, musicFile);

        if (error) throw error;

        const { data } = supabase.storage
          .from("greeting-music")
          .getPublicUrl(musicPath);

        musicUrl = data.publicUrl;
      }

      // ===== DATABASE INSERT =====
      const { error: dbError } = await supabase.from("greetings").insert({
        user_id: user.id,
        short_code: shortCode,
        occasion: currentOccasion?.id,
        title: formData.title,
        recipient_name: formData.recipientName,
        sender_name: formData.senderName,
        messages: filteredMessages,
        images: uploadedImageUrls,
        music_url: musicUrl,
        password: formData.password || null,
        expires_at: expiresAt.toISOString(),
        share_link: shareLink,
        is_active: true,
        views_count: 0,
      });

      if (dbError) throw dbError;

      // Save to localStorage for offline access
      const greetingData: GreetingData = {
        id: shortCode,
        occasion: currentOccasion?.id || 'birthday',
        title: formData.title,
        recipientName: formData.recipientName,
        senderName: formData.senderName,
        messages: filteredMessages,
        images: uploadedImageUrls,
        musicUrl: musicUrl || undefined,
        password: formData.password || undefined,
        createdAt: new Date(),
      };

      localStorage.setItem(`greeting-${shortCode}`, JSON.stringify(greetingData));

      setGeneratedLink(shareLink);
      toast.success("Greeting created successfully!");

    } catch (error) {
      console.error("Error creating greeting:", error);
      toast.error("Failed to create greeting. Please try again.");
      setIsSubmitting(false);
    }
  };

  // ===== SHARE HANDLERS =====
  const handleCopyLink = async () => {
    if (!generatedLink) return;

    try {
      await navigator.clipboard.writeText(generatedLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Link copied to clipboard!");
    } catch {
      toast.error("Failed to copy link");
    }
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

    const encodedLink = encodeURIComponent(generatedLink);
    const shareMessage = encodeURIComponent(
      `Hey Dear ${formData.recipientName} ❤️\n\nI made something special just for you, and it's more than just a message…\n\nIt's a little surprise filled with memories, smiles, and a message from my heart.\n\nOpen it here:\n${generatedLink}\n\nI hope it brightens your day, makes you smile, and reminds you how special you truly are ✨`
    );

    return {
      whatsapp: `https://wa.me/?text=${shareMessage}`,
      telegram: `https://t.me/share/url?url=${encodedLink}&text=${shareMessage}`,
      email: `mailto:?subject=A Special Greeting For You 💌&body=${shareMessage}`,
    };
  };

  const shareUrls = getShareUrls();

  // ===== SUCCESS SCREEN =====
  if (generatedLink) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 py-6 px-3 sm:py-8 sm:px-4 flex items-center justify-center">
        <div className="max-w-md w-full glass-card rounded-2xl p-5 sm:p-8 text-center space-y-5 sm:space-y-6 animate-fade-up">
          <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto bg-gradient-to-br from-primary to-coral rounded-full flex items-center justify-center">
            <Check className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
          </div>
          
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-foreground mb-2">
              Your Greeting is Ready! 🎉
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Share this unique link with your loved one
            </p>
          </div>

          <div className="bg-muted/50 rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Input
              value={generatedLink}
              readOnly
              className="flex-1 bg-transparent border-0 text-center font-mono text-xs sm:text-sm"
            />
            <Button
              onClick={handleCopyLink}
              variant="gradient"
              size="sm"
              className="w-full sm:w-auto shrink-0"
            >
              {copied ? (
                <span className="flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  Copied!
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Copy className="w-4 h-4" />
                  Copy Link
                </span>
              )}
            </Button>
          </div>

          <div className="text-sm text-muted-foreground">
            <p>Expires on: {expiresAt && format(expiresAt, 'PPP')}</p>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground">
              Share your creation with loved ones!
            </p>

            <div className="flex justify-center gap-3 flex-wrap">
              <Button
                size="icon"
                variant="outline"
                onClick={handleNativeShare}
                title="Share"
              >
                <Send className="w-5 h-5" />
              </Button>

              <Button
                size="icon"
                variant="outline"
                onClick={() => window.open(shareUrls.email, "_blank")}
                title="Share via Email"
              >
                <Mail className="w-5 h-5" />
              </Button>

              <Button
                size="icon"
                variant="outline"
                onClick={() => window.open(shareUrls.whatsapp, "_blank")}
                title="Share via WhatsApp"
              >
                <MessageCircle className="w-5 h-5 text-green-500" />
              </Button>

              <Button
                size="icon"
                variant="outline"
                onClick={() => window.open(shareUrls.telegram, "_blank")}
                title="Share via Telegram"
              >
                <SendHorizontal className="w-5 h-5 text-sky-500" />
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={onBack}
              >
                Create Another
              </Button>

              <Button
                variant="gradient"
                className="flex-1"
                onClick={() => window.open(generatedLink, "_blank")}
              >
                Preview
              </Button>
            </div>

            <p className="text-xs text-red-600 font-semibold">
              NOTE: This link cannot be recovered if it is lost, so please save it somewhere safe or share it quickly.
            </p>
          </div>
        </div>
      </div>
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
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 py-4 px-3 sm:py-8 sm:px-4 flex items-center justify-center">
        <div className="max-w-md w-full glass-card rounded-2xl p-6 sm:p-8 text-center animate-fade-up">
          <div className="w-16 h-16 mx-auto mb-5 bg-gradient-to-br from-amber-100 to-amber-200 rounded-full flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-amber-600" />
          </div>
          
          <h2 className="text-xl sm:text-2xl font-display font-bold text-foreground mb-3">
            Unlock Premium Features
          </h2>
          
          <p className="text-muted-foreground mb-6 text-sm sm:text-base leading-relaxed">
            Creating beautiful greetings is our passion, and we'd love to offer you the best experience! 
            Upgrade to our Premium Plan to continue creating magical moments for your loved ones.
          </p>

          <div className="bg-amber-50/50 rounded-xl p-4 mb-6">
            <p className="text-sm font-medium text-amber-800">
              🎁 Get 100 tokens to create your first greeting!
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              onClick={() => navigate('/premium')}
              variant="gradient"
              className="w-full py-3"
            >
              Upgrade to Premium
            </Button>
            
            <Button
              onClick={() => {
                setShowTokenWarning(false);
                onBack();
              }}
              variant="outline"
              className="w-full"
            >
              Maybe Later
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ===== MAIN FORM =====
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 py-4 px-3 sm:py-8 sm:px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-2 sm:gap-4 mb-6 sm:mb-8">
          <Button variant="ghost" onClick={onBack} className="group shrink-0 px-2 sm:px-4">
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 sm:mr-2 group-hover:-translate-x-1 transition-transform" />
            <span className="hidden sm:inline">Back</span>
          </Button>
          <div className="flex-1 text-center">
            <span className="text-3xl sm:text-4xl">{currentOccasion?.icon}</span>
            <h2 className="text-lg sm:text-2xl font-display font-bold text-foreground mt-1 sm:mt-2">
              {isEditing ? 'Edit Greeting' : `Create ${currentOccasion?.name} Greeting`}
            </h2>
          </div>
          <div className="w-10 sm:w-20" />
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          {/* Title */}
          <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up">
            <div>
              <Label htmlFor="title" className="text-sm sm:text-base font-medium">
                Greeting Title ✨
              </Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter a beautiful title..."
                className="mt-2 h-10 sm:h-12 text-base sm:text-lg"
              />
            </div>
          </div>

          {/* Names */}
          <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '100ms' }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <Label htmlFor="senderName" className="text-sm sm:text-base font-medium">
                  Your Name 💕 *
                </Label>
                <Input
                  id="senderName"
                  value={formData.senderName}
                  onChange={(e) => setFormData(prev => ({ ...prev, senderName: e.target.value }))}
                  placeholder="Your Name"
                  className="mt-2 h-10 sm:h-11"
                  required
                />
              </div>
              <div>
                <Label htmlFor="recipientName" className="text-sm sm:text-base font-medium">
                  Recipient Name 💖 *
                </Label>
                <Input
                  id="recipientName"
                  value={formData.recipientName}
                  onChange={(e) => setFormData(prev => ({ ...prev, recipientName: e.target.value }))}
                  placeholder="Who is this for?"
                  className="mt-2 h-10 sm:h-11"
                  required
                />
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <Label className="text-sm sm:text-base font-medium">
                Your Messages 💌 * (max 5)
              </Label>
              {messages.length < 5 && (
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  onClick={addMessage}
                  className="text-primary hover:text-primary/80 text-xs sm:text-sm"
                >
                  <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                  Add
                </Button>
              )}
            </div>
            
            <div className="space-y-3 sm:space-y-4">
              {messages.map((msg, index) => (
                <div key={index} className="relative group">
                  <div className="flex items-start gap-2">
                    <div className={cn(
                      "flex-shrink-0 w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-medium",
                      "bg-gradient-to-br from-primary to-coral text-white"
                    )}>
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <Textarea
                        value={msg}
                        onChange={(e) => updateMessage(index, e.target.value)}
                        placeholder={`Write your ${index === 0 ? 'heartfelt' : 'next'} message here...`}
                        className="min-h-[80px] sm:min-h-[100px] resize-none text-sm sm:text-base"
                        maxLength={500}
                      />
                      <div className="flex justify-end mt-1">
                        <span className={cn(
                          "text-xs",
                          msg.length >= 450 ? "text-amber-500" : "",
                          msg.length >= 500 ? "text-red-500 font-medium" : "text-muted-foreground"
                        )}>
                          {msg.length} / 500
                        </span>
                      </div>
                    </div>
                    {messages.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeMessage(index)}
                        className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive/80 p-1 sm:p-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            <p className="text-xs sm:text-sm text-muted-foreground">
              Each message will animate separately with beautiful slide effects
            </p>
          </div>

          {/* Images */}
          <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '200ms' }}>
            <Label className="text-sm sm:text-base font-medium flex items-center gap-2">
              <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              Upload Images 📸 (max 5) *
            </Label>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 sm:gap-4">
              {imagePreview.map((img, index) => (
                <div key={index} className="relative aspect-square rounded-lg sm:rounded-xl overflow-hidden group shadow-lg">
                  <img src={img} alt={`Upload ${index + 1}`} className="w-full h-full object-cover"/>
                  <div className="absolute inset-0 bg-black/40 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity" />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute top-1 right-1 sm:top-2 sm:right-2 w-5 h-5 sm:w-7 sm:h-7 bg-destructive text-white rounded-full flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shadow-lg"
                  >
                    <X className="w-3 h-3 sm:w-4 sm:h-4" />
                  </button>
                  <div className="absolute bottom-1 left-1 sm:bottom-2 sm:left-2 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-full bg-black/50 text-white text-[10px] sm:text-xs">
                    {index + 1}
                  </div>
                </div>
              ))}
              
              {images.length + existingImages.length < 5 && (
                <label className="aspect-square rounded-lg sm:rounded-xl border-2 border-dashed border-primary/30 flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-all duration-300 group p-2">
                  <Upload className="w-5 h-5 sm:w-8 sm:h-8 text-muted-foreground mb-1 sm:mb-2 group-hover:text-primary transition-colors" />
                  <span className="text-[10px] sm:text-sm text-muted-foreground group-hover:text-primary transition-colors text-center">Add Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            
            <p className="text-xs sm:text-sm text-muted-foreground">
              Images will be shown in a beautiful Ken Burns slideshow
            </p>
          </div>

          {/* Music Upload */}
          <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '250ms' }}>
            <Label className="text-sm sm:text-base font-medium flex items-center gap-2">
              <Music className="w-4 h-4 sm:w-5 sm:h-5" />
              Background Music 🎵
            </Label>
            
            {musicFile ? (
              <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-muted/50 rounded-lg sm:rounded-xl">
                <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary to-coral rounded-full flex items-center justify-center shrink-0">
                  <Music className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate text-sm sm:text-base">{musicFile.name}</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {(musicFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={removeMusicFile}
                  className="text-destructive hover:text-destructive/80 p-1 sm:p-2"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center p-5 sm:p-8 border-2 border-dashed border-primary/30 rounded-lg sm:rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition-all duration-300 group">
                <Upload className="w-8 h-8 sm:w-10 sm:h-10 text-muted-foreground mb-2 sm:mb-3 group-hover:text-primary transition-colors" />
                <span className="text-sm sm:text-base font-medium text-muted-foreground group-hover:text-primary transition-colors text-center">
                  Upload Music File
                </span>
                <span className="text-xs sm:text-sm text-muted-foreground mt-1 text-center">
                  MP3, WAV, OGG (max 10MB)
                </span>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleMusicUpload}
                  className="hidden"
                />
              </label>
            )}
            
            <p className="text-xs sm:text-sm text-muted-foreground">
              Music starts automatically when the envelope opens!
            </p>
          </div>

          {/* Expiry Date */}
          <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '300ms' }}>
            <Label className="text-sm sm:text-base font-medium flex items-center gap-2">
              <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
              Expiry Date 📅 *
            </Label>
            
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal h-10 sm:h-12 text-sm sm:text-base",
                    !expiresAt && "text-muted-foreground"
                  )}
                >
                  <Calendar className="mr-2 h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {expiresAt ? format(expiresAt, "PPP") : "Select expiry date"}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  mode="single"
                  selected={expiresAt}
                  onSelect={setExpiresAt}
                  disabled={(date) => date < new Date()}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
            
            <p className="text-xs sm:text-sm text-muted-foreground">
              The greeting link will no longer work after this date
            </p>
          </div>

          {/* Password Protection */}
          <div className="glass-card rounded-xl sm:rounded-2xl p-4 sm:p-6 space-y-3 sm:space-y-4 animate-fade-up" style={{ animationDelay: '350ms' }}>
            <Label htmlFor="password" className="text-sm sm:text-base font-medium flex items-center gap-2">
              <Lock className="w-4 h-4 sm:w-5 sm:h-5" />
              Password Protection 🔐 (optional)
            </Label>
            <Input
              id="password"
              type="password"
              value={formData.password}
              onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
              placeholder="Set a password for privacy"
              className="mt-2 h-10 sm:h-11"
            />
            <p className="text-xs sm:text-sm text-muted-foreground">
              Only people with the password can view your greeting
            </p>
          </div>

          {/* Submit Button - Full Width */}
          <div className="animate-fade-up" style={{ animationDelay: '400ms' }}>
            <Button
              type="submit"
              variant="gradient"
              size="xl"
              className="w-full shadow-xl text-base sm:text-lg py-4 sm:py-5"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Creating Magic...</span>
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Generate Shareable Link</span>
                </span>
              )}
            </Button>
          </div>
        </form>

        {/* Footer */}
        <footer className="mt-8 pt-6 border-t border-border/30">
          <div className="max-w-5xl mx-auto">
            {/* Footer Links */}
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
              <a href="/" className="font-semibold text-primary hover:underline">Home</a>
              <a href="/about" className="font-semibold text-primary hover:underline">About Us</a>
              <a href="/contact" className="font-semibold text-primary hover:underline">Contact Us</a>
              <a href="/terms" className="font-semibold text-primary hover:underline">Terms & Conditions</a>
              <a href="/privacy" className="font-semibold text-primary hover:underline">Privacy Policy</a>
              <a href="/information" className="font-semibold text-primary hover:underline">Information</a>
              <a href="/premium" className="font-semibold text-primary hover:underline">Premium Plan</a>
            </div>

            <div className="my-6 border-t border-border" />

            {/* Copyright */}
            <div className="text-center">
              <p className="text-xs sm:text-sm text-muted-foreground">
                Made with ❤️ for Special Moments
              </p>
              <p className="mt-1 text-[10px] sm:text-xs text-muted-foreground/60">
                © {new Date().getFullYear()} Special Wishes. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default CreateGreetingForm;