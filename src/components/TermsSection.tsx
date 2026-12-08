import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const TermsSection = () => {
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
            <CardTitle className="text-2xl">Terms & Conditions</CardTitle>
            <CardDescription>
              Please read these terms carefully before using the platform
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 text-foreground/80 text-sm leading-relaxed">

        {/* 1. Acceptance of Terms */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or using this website, you agree to be bound by these
            Terms & Conditions. If you do not agree, you must not use the platform.
          </p>
        </div>

        {/* 2. Eligibility */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            2. Eligibility
          </h2>
          <p>
            You must be at least 15 years old to use this service. By using the
            platform, you confirm that you meet this requirement.
          </p>
        </div>

        {/* 3. Account Registration */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            3. Account Registration
          </h2>
          <p>
            Users may sign in using Google authentication. You are responsible
            for maintaining the confidentiality of your account and for all
            activities that occur under your account.
          </p>
        </div>

        {/* 4. User Responsibilities */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            4. User Responsibilities
          </h2>
          <ul className="list-disc ml-6">
            <li>Do not upload illegal, harmful, or abusive content.</li>
            <li>Do not upload copyrighted material without permission.</li>
            <li>Do not attempt unauthorized access to the system.</li>
            <li>Do not interfere with the platform’s security or functionality.</li>
          </ul>
        </div>

        {/* 5. Content Ownership */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            5. Content Ownership
          </h2>
          <p>
            You retain ownership of the content you upload. However, by uploading
            content, you grant us a limited license to store and display it for
            the purpose of operating the platform.
          </p>
        </div>

        {/* 6. Greeting Expiry */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            6. Greeting Expiry
          </h2>
          <p>
            Greetings may expire based on the selected expiry date. After expiry,
            content may become inaccessible or permanently deleted.
          </p>
        </div>

        {/* 7. Payments & Premium Features */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            7. Payments & Premium Features
          </h2>
          <p>
            Premium features are processed securely through Cashfree Payments.
            We do not store card or banking information. Payment disputes must
            be handled according to the payment provider’s policies.
          </p>
        </div>

        {/* 8. Refund Policy */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            8. Refund Policy
          </h2>
          <p>
            Payments for premium features are generally non-refundable unless
            required by applicable law. For refund inquiries, please contact
            support.
          </p>
        </div>

        {/* 9. Service Availability */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            9. Service Availability
          </h2>
          <p>
            The platform is provided “as is” without guarantees of uninterrupted
            availability. We may modify, suspend, or discontinue services at
            any time without prior notice.
          </p>
        </div>

        {/* 10. Limitation of Liability */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            10. Limitation of Liability
          </h2>
          <p>
            We are not liable for any indirect, incidental, or consequential
            damages resulting from your use of the platform.
          </p>
        </div>

        {/* 11. Termination */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            11. Termination
          </h2>
          <p>
            We reserve the right to suspend or terminate accounts that violate
            these Terms & Conditions.
          </p>
        </div>

        {/* 12. Changes to Terms */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            12. Changes to Terms
          </h2>
          <p>
            We may update these Terms & Conditions at any time. Continued use
            of the platform after changes constitutes acceptance of the updated terms.
          </p>
        </div>

        {/* 13. Governing Law */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            13. Governing Law
          </h2>
          <p>
            These Terms & Conditions are governed by the laws of India. Any
            disputes shall be subject to the jurisdiction of Indian courts.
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
