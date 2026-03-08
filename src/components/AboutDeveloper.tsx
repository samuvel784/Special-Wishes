import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const AboutDeveloper = () => {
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
            <CardTitle className="text-2xl">About the Developer</CardTitle>
            <CardDescription>
              The person behind Special Wishes
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 text-gray-700 dark:text-gray-300">

        {/* Developer Introduction */}
        <div>
          <p>
            Hello, It's Me{" "}
            <span className="font-semibold text-pink-600 dark:text-pink-400">
              Sam
            </span>
            , a student and aspiring full-stack developer passionate about
            building useful and meaningful digital products.
          </p>

          <p>
            I actively learn modern web technologies and responsibly use AI tools
            to enhance productivity, improve code quality, and bring ideas to life.
            My goal is not just to build websites, but to create platforms that
            solve real problems and provide genuine value to users.
          </p>
        </div>

        {/* Vision & Growth */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            Vision & Mission
          </h2>
          <p>
            My long-term vision is to develop scalable, secure, and user-friendly
            applications that people can rely on daily. Every project I publish
            represents a step forward in improving my skills, understanding users
            better, and delivering higher-quality experiences.
          </p>

          <p>
            I believe in continuous improvement, transparency, and learning
            through real-world projects. Feedback from users plays a key role in
            shaping future updates and features.
          </p>
        </div>

        {/* About the Platform */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            About Special Wishes
          </h2>
          <p>
            Special Wishes is a digital greeting platform designed to make
            celebrations more personal and memorable. Users can create
            customized greeting pages for birthdays, anniversaries, and other
            important occasions.
          </p>

          <p>
            The platform allows users to:
          </p>

          <ul className="list-disc list-inside space-y-1">
            <li>Create personalized greeting pages</li>
            <li>Add custom messages</li>
            <li>Upload images</li>
            <li>Attach background music links</li>
            <li>Protect greetings with passwords (optional)</li>
            <li>Set expiry dates for greeting visibility</li>
            <li>Share greeting links securely</li>
          </ul>

          <p>
            The system is built with a focus on simplicity, privacy, and
            performance. User authentication is handled securely, and
            personal data is never sold or misused.
          </p>
        </div>

        {/* Technical Approach */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            Technology & Approach
          </h2>
          <p>
            The platform uses modern web technologies and cloud-based backend
            services to ensure reliability and scalability. Security practices
            such as authentication protection, database rules, and structured
            data handling are implemented to protect user information.
          </p>

          <p>
            Projects are deployed using professional hosting platforms,
            ensuring stable access and consistent performance.
          </p>
        </div>

        {/* Future Plans */}
        <div>
          <h2 className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            Future Plans
          </h2>
          <p>
            Special Wishes is continuously evolving. Planned improvements include:
          </p>

          <ul className="list-disc list-inside space-y-1">
            <li>Enhanced design templates</li>
            <li>Improved sharing features</li>
            <li>Premium customization options</li>
            <li>Mobile app expansion</li>
            <li>Performance optimizations</li>
          </ul>

          <p className="text-lg font-semibold text-pink-600 dark:text-pink-400">
            This is just the beginning. More features and improvements are on the way.
          </p>
        </div>

      </CardContent>
    </Card>
  );
};
