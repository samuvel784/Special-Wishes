import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const PrivacySection = () => {
  return (
    <Card className="w-full max-w-4xl mx-auto mt-8 bg-gradient-to-br from-pink-50 to-purple-50 dark:from-slate-800 dark:to-slate-900">
      <CardHeader>
        <div className="flex items-center gap-4">
          <img
            src="/heart.ico"
            alt="Special Wishes Logo"
            className="w-16 h-16 object-contain"
          />
          <div>
            <CardTitle className="text-2xl">Privacy Policy</CardTitle>
            <CardDescription>Your data, handled with care</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 text-foreground/80 text-sm leading-relaxed">
        
        {/* 1. Introduction */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            1. Introduction
          </h2>
          <p>
            Welcome to [
            <span className="font-semibold text-pink-600 dark:text-pink-400">
              Special Wishes
            </span>
            ]. We respect your
            privacy and are committed to protecting your personal information.
            This Privacy Policy explains how we collect, use, store, and protect
            your data when you use our website and services.
          </p>
          <p className="mt-2">
            By using our service, you agree to this Privacy Policy.
          </p>
        </div>

        {/* 2. Information We Collect */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            2. Information We Collect
          </h2>

          <h4 className="font-medium mt-3 text-blue-500">A. Account Information</h4>
          <ul className="list-disc ml-6">
            <li>Full name</li>
            <li>Email address</li>
            <li>Google profile image (if available)</li>
            <li>Google account ID</li>
          </ul>
          <p className="mt-1">We do NOT collect your Google password.</p>

          <h4 className="font-medium mt-3 text-blue-500">B. Greeting Content</h4>
          <ul className="list-disc ml-6">
            <li>Recipient name</li>
            <li>Sender name</li>
            <li>Messages you write</li>
            <li>Uploaded images</li>
            <li>Uploaded music</li>
            <li>Expiry date</li>
            <li>Password, if set (stored only as a one-way hash; we cannot read it)</li>
          </ul>

          <h4 className="font-medium mt-3 text-blue-500">C. Payment Information</h4>
          <ul className="list-disc ml-6">
            <li>Transaction ID</li>
            <li>Payment status</li>
            <li>Payment timestamp</li>
          </ul>
          <p className="mt-1">
            We do NOT store credit or debit card details. Payments are securely
            processed by Cashfree Payments.
          </p>

          <h4 className="font-medium mt-3 text-blue-500">D. Technical Information</h4>
          <ul className="list-disc ml-6">
            <li>IP address</li>
            <li>Browser type</li>
            <li>Device type</li>
            <li>Usage logs</li>
            <li>Access timestamps</li>
          </ul>
        </div>

        {/* 3. Use of Information */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            3. Use of Information
          </h2>
          <ul className="list-disc ml-6">
            <li>Create and manage your account</li>
            <li>Enable greeting creation and sharing</li>
            <li>Process payments</li>
            <li>Improve platform performance</li>
            <li>Prevent fraud and abuse</li>
            <li>Comply with legal obligations</li>
          </ul>
          <p className="mt-2 font-medium">We do not sell your personal data.</p>
        </div>

        {/* 4. Google Sign-In */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            4. Google Sign-In & Authentication
          </h2>
          <p>
            We use Google authentication services. When you sign in with Google,
            we receive only basic profile information such as your name, email,
            and profile picture. We do not access your contacts, files, or other
            private Google data. Authentication is handled securely via OAuth 2.0.
          </p>
        </div>

        {/* 5. Data Storage */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            5. Data Storage & Security
          </h2>
          <p>
            We use Supabase to store account data, greeting content, and uploaded
            files. Security measures include encrypted HTTPS connections,
            role-based database access, secure authentication tokens, and
            restricted backend service keys.
          </p>
        </div>

        {/* 6. File Uploads */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            6. File Uploads & Content Responsibility
          </h2>
          <p>
            Uploaded images and music files are stored securely and accessible
            only through generated links. Users are responsible for ensuring
            uploaded content does not violate copyright laws.
          </p>
        </div>

        {/* 7. Data Retention */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            7. Data Retention
          </h2>
          <p>
            We retain your data as long as your account is active, until greetings
            expire (if applicable), or until deletion is requested. Certain data
            may be retained for legal or security reasons.
          </p>
        </div>

        {/* 8. Account Deletion */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            8. Account Deletion
          </h2>
          <p>
            You may request account deletion by contacting:
            <br />
            📧 samuvel072@gmail.com
          </p>
        </div>

        {/* 9. Cookies */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            9. Cookies & Tracking
          </h2>
          <p>
            We may use cookies to maintain login sessions and improve user
            experience. You may disable cookies in your browser settings; some
            features, such as staying signed in, will not work without them.
          </p>
        </div>

        {/* 10. Third-Party Services */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            10. Third-Party Services
          </h2>
          <p>
            We rely on Supabase (database and file storage), Google
            (authentication and website analytics), Cashfree Payments (payment
            processing), and Adsterra (advertising). Each service has its own
            privacy policy.
          </p>
        </div>

        {/* 11. Compliance */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            11. Compliance with Indian Laws
          </h2>
          <p>
            We process personal data in accordance with applicable Indian data
            protection laws and regulations.
          </p>
        </div>

        {/* 12. Children */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            12. Children's Privacy
          </h2>
          <p>
            Our service is not intended for children under 15 years of age. We do
            not knowingly collect data from minors.
          </p>
        </div>

        {/* 13. Updates */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            13. Updates to Privacy Policy
          </h2>
          <p>
            We may update this Privacy Policy from time to time. Updates will be
            posted on this page.
          </p>
        </div>

        {/* 14. Contact */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            14. Contact Information
          </h2>
          <p>
            Website: special-wishes-kohl.vercel.app
            <br />
            For any further communication, please reach out through the portfolio
            link below or email samuvel072@gmail.com.
          </p>

          {/* Social Buttons */}
          <div className="flex flex-wrap justify-end gap-4 mt-8">
            <a
              href="https://portfolio-beta-sam.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-5 py-2 bg-gradient-to-r from-pink-500 to-red-500 text-white rounded-lg shadow-md hover:shadow-lg transition duration-300"
            >
              Contact via Portfolio
            </a>
          </div>
        </div>

      </CardContent>
    </Card>
  );
};
