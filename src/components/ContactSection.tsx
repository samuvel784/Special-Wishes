import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const ContactSection = () => {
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
            <CardTitle className="text-2xl">Contact & Support</CardTitle>
            <CardDescription>
              Get in touch for support, feedback, or collaboration
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col justify-between text-gray-700 dark:text-gray-300">
        <div className="space-y-5">

          <p>
            Special Wishes is independently developed and maintained by a solo
            developer. Every feature, update, and improvement is carefully built
            with user experience, privacy, and reliability in mind.
          </p>

          <p>
            If you experience technical issues, have suggestions for new
            features, want to report a bug, or simply wish to share feedback,
            you are welcome to reach out through the platforms listed below.
          </p>

          <div>
            <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
              Support & Inquiries
            </h2>
            <ul className="list-disc list-inside space-y-1 mt-2">
              <li>Technical support</li>
              <li>Bug reports</li>
              <li>Feature suggestions</li>
              <li>Account-related questions</li>
              <li>Business or collaboration inquiries</li>
            </ul>
          </div>

          <p>
            While there is currently no dedicated email helpdesk system,
            all genuine messages received through social platforms are reviewed.
            Please allow reasonable time for a response, as this project is
            managed independently.
          </p>

          <p>
            For important concerns related to privacy, copyright, or policy
            matters, please clearly mention the issue in your message so it can
            be prioritized accordingly.
          </p>

          <p className="font-semibold text-pink-600 dark:text-pink-400">
            Your feedback helps improve the platform and shape future updates.
            Thank you for being part of the journey.
          </p>
        </div>

        {/* Social Buttons */}
        <div className="flex flex-wrap justify-end gap-4 mt-8">
          <a 
            href="https://www.instagram.com/carrot___07?igsh=bG13c3VsZzhubzQz" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="inline-flex items-center justify-center px-5 py-2 bg-gradient-to-r from-pink-500 to-purple-500 text-white rounded-lg shadow-md hover:shadow-lg transition duration-300"
          >
            Contact via Instagram
          </a>

          <a 
            href="https://t.me/+UdPK_9LbuUw0YmM9" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="inline-flex items-center justify-center px-5 py-2 bg-gradient-to-r from-blue-500 to-teal-500 text-white rounded-lg shadow-md hover:shadow-lg transition duration-300"
          >
            Join Telegram Community
          </a>
        </div>
      </CardContent>
    </Card>
  );
};
