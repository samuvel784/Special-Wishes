import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const TermsSection = () => {
  return (
    <Card className="w-full max-w-4xl mx-auto mt-8 bg-gradient-to-br from-pink-50 to-purple-50 dark:from-gray-800 dark:to-gray-900">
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

      <CardContent className="space-y-6 text-gray-700 dark:text-gray-300 text-sm leading-relaxed">

        {/* 1. Acceptance of Terms */}
        <div>
          <h3 className="font-semibold text-lg mb-2">1. Acceptance of Terms</h3>
          <p>
            By accessing or using this website, you agree to be bound by these
            Terms & Conditions. If you do not agree, you must not use the platform.
          </p>
        </div>

        {/* 2. Eligibility */}
        <div>
          <h3 className="font-semibold text-lg mb-2">2. Eligibility</h3>
          <p>
            You must be at least 13 years old to use this service. By using the
            platform, you confirm that you meet this requirement.
          </p>
        </div>

        {/* 3. Account Registration */}
        <div>
          <h3 className="font-semibold text-lg mb-2">3. Account Registration</h3>
          <p>
            Users may sign in using Google authentication. You are responsible
            for maintaining the confidentiality of your account and for all
            activities that occur under your account.
          </p>
        </div>

        {/* 4. User Responsibilities */}
        <div>
          <h3 className="font-semibold text-lg mb-2">4. User Responsibilities</h3>
          <ul className="list-disc ml-6">
            <li>Do not upload illegal, harmful, or abusive content.</li>
            <li>Do not upload copyrighted material without permission.</li>
            <li>Do not attempt unauthorized access to the system.</li>
            <li>Do not interfere with the platform’s security or functionality.</li>
          </ul>
        </div>

        {/* 5. Content Ownership */}
        <div>
          <h3 className="font-semibold text-lg mb-2">5. Content Ownership</h3>
          <p>
            You retain ownership of the content you upload. However, by uploading
            content, you grant us a limited license to store and display it for
            the purpose of operating the platform.
          </p>
        </div>

        {/* 6. Greeting Expiry */}
        <div>
          <h3 className="font-semibold text-lg mb-2">6. Greeting Expiry</h3>
          <p>
            Greetings may expire based on the selected expiry date. After expiry,
            content may become inaccessible or permanently deleted.
          </p>
        </div>

        {/* 7. Payments & Premium Features */}
        <div>
          <h3 className="font-semibold text-lg mb-2">7. Payments & Premium Features</h3>
          <p>
            Premium features are processed securely through Cashfree Payments.
            We do not store card or banking information. Payment disputes must
            be handled according to the payment provider’s policies.
          </p>
        </div>

        {/* 8. Refund Policy */}
        <div>
          <h3 className="font-semibold text-lg mb-2">8. Refund Policy</h3>
          <p>
            Payments for premium features are generally non-refundable unless
            required by applicable law. For refund inquiries, please contact
            support.
          </p>
        </div>

        {/* 9. Service Availability */}
        <div>
          <h3 className="font-semibold text-lg mb-2">9. Service Availability</h3>
          <p>
            The platform is provided “as is” without guarantees of uninterrupted
            availability. We may modify, suspend, or discontinue services at
            any time without prior notice.
          </p>
        </div>

        {/* 10. Limitation of Liability */}
        <div>
          <h3 className="font-semibold text-lg mb-2">10. Limitation of Liability</h3>
          <p>
            We are not liable for any indirect, incidental, or consequential
            damages resulting from your use of the platform.
          </p>
        </div>

        {/* 11. Termination */}
        <div>
          <h3 className="font-semibold text-lg mb-2">11. Termination</h3>
          <p>
            We reserve the right to suspend or terminate accounts that violate
            these Terms & Conditions.
          </p>
        </div>

        {/* 12. Changes to Terms */}
        <div>
          <h3 className="font-semibold text-lg mb-2">12. Changes to Terms</h3>
          <p>
            We may update these Terms & Conditions at any time. Continued use
            of the platform after changes constitutes acceptance of the updated terms.
          </p>
        </div>

        {/* 13. Governing Law */}
        <div>
          <h3 className="font-semibold text-lg mb-2">13. Governing Law</h3>
          <p>
            These Terms & Conditions are governed by the laws of India. Any
            disputes shall be subject to the jurisdiction of Indian courts.
          </p>
        </div>

        {/* 14. Contact */}
        <div>
          <h3 className="font-semibold text-lg mb-2">14. Contact Information</h3>
          <p>
            For questions regarding these Terms & Conditions, contact:
            <br />
            📧 your-email@example.com
          </p>
        </div>

      </CardContent>
    </Card>
  );
};
