


export function FormFooter() {
  return (
    <>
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
    </>
  );
}
