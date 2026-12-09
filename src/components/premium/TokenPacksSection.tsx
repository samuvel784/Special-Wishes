import { Coins } from 'lucide-react';
import { greetingsForTokens, tokensForAmount, TOKENS_PER_GREETING } from '@/lib/tokenPricing';
import { PlanCarousel } from '@/components/premium/PlanCarousel';
import { PriceCard, type Accent } from '@/components/premium/PriceCard';

interface TokenPack {
  id: string;
  name: string;
  price: number;
  description: string;
  isPopular: boolean;
  accent: Accent;
  buttonShadow: string;
}

// One-time token top-ups. Token counts are DERIVED from the server's own pricing rule
// (src/lib/tokenPricing.ts mirrors backend/lib/cashfree.js), so the card can never promise a
// different balance than the payment actually credits.
const TOKEN_PACKS: TokenPack[] = [
  {
    id: 'starter',
    name: 'Starter Pack',
    price: 5,
    description: 'A small top-up for a single greeting',
    isPopular: false,
    accent: {
      accent: '#f43f5e',
      accentSoft: 'rgba(244,63,94,0.12)',
      shadow: 'rgba(244,63,94,0.35)',
      gradient: 'linear-gradient(135deg, #e11d48, #e7e7e7c7)',
      bar: 'linear-gradient(90deg, #e11d48, #f43f5e, #fb7185)',
    },
    buttonShadow: 'rgba(244,63,94,0.35)',
  },
  {
    id: 'pro',
    name: 'Pro Pack',
    price: 20,
    description: 'A little extra for a few celebrations',
    isPopular: true,
    accent: {
      accent: '#a855f7',
      accentSoft: 'rgba(168,85,247,0.12)',
      shadow: 'rgba(168,85,247,0.4)',
      gradient: 'linear-gradient(135deg, #7c3aed, #e7e7e7c7)',
      bar: 'linear-gradient(90deg, #7c3aed, #a855f7, #c084fc)',
    },
    buttonShadow: 'rgba(168,85,247,0.4)',
  },
  {
    id: 'premium',
    name: 'Premium Pack',
    price: 100,
    description: 'For a busy year of celebrations',
    isPopular: false,
    accent: {
      accent: '#d414df',
      accentSoft: 'rgba(179, 29, 137, 0.41)',
      shadow: 'rgba(255, 0, 242, 0.31)',
      gradient: 'linear-gradient(135deg, #fc08f4, #e7e7e7a9)',
      bar: 'linear-gradient(90deg, #db2398, #bd3aa7, #b90a84)',
    },
    buttonShadow: 'rgba(255, 0, 242, 0.31)',
  },
  {
    id: 'elite',
    name: 'Elite Pack',
    price: 200,
    description: 'A large top-up for regular senders',
    isPopular: false,
    accent: {
      accent: '#0ea5e9',
      accentSoft: 'rgba(14,165,233,0.12)',
      shadow: 'rgba(14,165,233,0.35)',
      gradient: 'linear-gradient(135deg, #0284c7, #e7e7e7c7)',
      bar: 'linear-gradient(90deg, #0284c7, #0ea5e9, #38bdf8)',
    },
    buttonShadow: 'rgba(14,165,233,0.35)',
  },
];

/** Token top-ups in their own centred carousel, below Creation Plans. */
export function TokenPacksSection({ onBuy, loadingId }: { onBuy: (price: number, id: string) => void; loadingId: string | null }) {
  const cards = TOKEN_PACKS.map((pack) => {
    const tokens = tokensForAmount(pack.price);
    const greetingCount = greetingsForTokens(tokens);
    return (
      <PriceCard
        key={pack.id}
        accent={pack.accent}
        popular={pack.isPopular}
        badge={`${greetingCount} ${greetingCount === 1 ? 'Greeting' : 'Greetings'}`}
        title={pack.name}
        description={pack.description}
        price={String(pack.price)}
        priceNote="One-time purchase · no auto-renewal"
        pillIcon={<Coins style={{ width: 26, height: 26 }} fill="currentColor" />}
        pillTitle={`${tokens} Tokens`}
        pillSub={`About ${greetingCount} greeting${greetingCount === 1 ? '' : 's'} at ${TOKENS_PER_GREETING} tokens each`}
        features={[
          `Up to ${greetingCount} animated greetings`,
          '2D envelope animations',
          'Background music & slideshow',
          'Mobile & desktop optimised',
          'Secure cloud storage',
          'Shareable link',
        ]}
        buttonLabel={`Buy Now · ₹${pack.price}`}
        onAction={() => onBuy(pack.price, pack.id)}
        disabled={loadingId !== null}
        loading={loadingId === pack.id}
        note="Secure payment via Cashfree · Tokens added instantly"
      />
    );
  });

  return (
    <section aria-labelledby="token-topups-heading" className="mx-auto w-full" data-testid="token-topups">
      <h2 id="token-topups-heading" className="mb-1 text-center font-display text-2xl font-bold text-white" style={{ fontFamily: "'DM Serif Display', serif", fontWeight: 400 }}>
        Token Top-ups
      </h2>
      <p className="mb-7 text-center text-sm text-white/70">
        Prefer pay-as-you-go? Buy tokens once — they never expire and work with every plan.
      </p>

      <PlanCarousel ariaLabel="Token top-ups" labels={TOKEN_PACKS.map((p) => p.name)}>
        {cards}
      </PlanCarousel>
    </section>
  );
}
