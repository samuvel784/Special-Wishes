import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const InformationSection = () => {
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
            <CardTitle className="text-2xl">Information & Policies</CardTitle>
            <CardDescription>
              Important information about our platform and policies
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 text-foreground/80">

        {/* Platform Information */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            About the Platform
          </h2>
          <p>
            Special Wishes allows users to create personalized digital greeting
            pages for birthdays, anniversaries, and other special occasions.
            Users can customize messages, upload images, and share greeting links
            securely.
          </p>
        </div>

        {/* Google Sign-In */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            Google Sign-In Information
          </h2>
          <p>
            We use Google authentication to allow secure account access.
            Only basic profile information such as name and email address is
            collected for login and account management purposes.
          </p>
          <p>
            We do not access Gmail, Google Drive, or any other Google services.
            We never sell user information. It is only shared with the service
            providers that run the platform (listed in our Privacy Policy).
          </p>
        </div>

        {/* Refund Policy */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            Refund Policy
          </h2>

          <p>
            Our platform provides digital content creation services. Once a greeting
            page or premium feature is successfully generated and made accessible,
            the service is considered delivered and non-reversible.
          </p>

          <p>
            In the event of technical payment issues, transaction failures, or
            processing errors where the amount has been successfully received by
            our payment system, the transaction will be treated as completed and
            will not be eligible for a refund.
          </p>

          <p>
            Users are responsible for ensuring accurate payment details and stable
            internet connectivity during checkout. We recommend verifying payment
            status with your bank or payment provider before raising a concern.
          </p>

          <p>
            Refunds will not be issued for incorrect user input, misuse of the
            platform, duplicate submissions, or requests made outside of the
            officially defined eligibility period.
          </p>
        </div>

        {/* Cookie Policy */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            Cookie Policy
          </h2>
          <p>
            We use cookies to maintain secure login sessions, improve user
            experience, and ensure proper platform functionality.
          </p>
          <p>
            Essential cookies are required for authentication and security.
            Disabling cookies may affect certain features of the platform.
          </p>
        </div>

        {/* Disclaimer */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            Disclaimer
          </h2>
          <p>
            The platform is provided "as is" without guarantees of uninterrupted
            availability or error-free operation.
          </p>
          <p>
            Users are solely responsible for the content they upload, including
            messages, images, and shared links.
          </p>
          <p>
            We are not liable for data loss, expired greetings, or unauthorized
            access resulting from user negligence.
          </p>
        </div>

        {/* DMCA / Copyright */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            DMCA & Copyright Policy
          </h2>
          <p>
            Users must only upload content they own or have permission to use.
            Uploading copyrighted material without authorization is strictly
            prohibited.
          </p>
          <p>
            If you believe your copyrighted content has been used without
            permission, please contact us with proper documentation so we can
            review and take appropriate action.
          </p>
          <p>
            Accounts repeatedly violating copyright rules may be suspended
            or permanently terminated.
          </p>
        </div>

      </CardContent>
    </Card>
  );
};
