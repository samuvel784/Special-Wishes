import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const InformationSection = () => {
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
            <CardTitle className="text-2xl">Information & Policies</CardTitle>
            <CardDescription>
              Important information about our platform and policies
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 text-gray-700 dark:text-gray-300">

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
            User information is never sold or shared with third parties.
          </p>
        </div>

        {/* Refund Policy */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            Refund Policy
          </h2>
          <p>
            Our services involve digital content creation. Once a greeting
            page is generated and accessible, it is considered delivered.
          </p>
          <p>
            Refund requests for premium features must be submitted within
            48 hours of purchase and may be approved only if the service has
            not been extensively used.
          </p>
          <p>
            Refunds are not provided for incorrect user input, misuse of the
            platform, or requests beyond the refund eligibility period.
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
