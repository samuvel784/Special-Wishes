import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

export const DiagnosticPage = () => {
  const [checks, setChecks] = useState({
    supabaseUrl: false,
    supabaseKey: false,
    envFileExists: false,
  });

  useEffect(() => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    setChecks({
      supabaseUrl: !!supabaseUrl && supabaseUrl !== 'https://placeholder.supabase.co',
      supabaseKey: !!supabaseKey && supabaseKey !== 'placeholder-key',
      envFileExists: !!supabaseUrl || !!supabaseKey,
    });

    console.log('Environment Check:', {
      supabaseUrl,
      hasKey: !!supabaseKey,
    });
  }, []);

  const allGood = checks.supabaseUrl && checks.supabaseKey;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-cream to-champagne/30 p-8 flex items-center justify-center">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-2xl">
            {allGood ? '✅ Configuration Check' : '⚠️ Setup Required'}
          </CardTitle>
          <CardDescription>
            {allGood
              ? 'Everything looks good! Your environment is configured.'
              : 'Please complete the setup steps below to use Special Wishes'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant={checks.envFileExists ? 'default' : 'destructive'}>
            <AlertDescription className="flex items-center gap-2">
              {checks.envFileExists ? (
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              ) : (
                <XCircle className="w-5 h-5" />
              )}
              <span>
                {checks.envFileExists ? '.env file detected' : 'No .env file found'}
              </span>
            </AlertDescription>
          </Alert>

          <Alert variant={checks.supabaseUrl ? 'default' : 'destructive'}>
            <AlertDescription className="flex items-center gap-2">
              {checks.supabaseUrl ? (
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              ) : (
                <XCircle className="w-5 h-5" />
              )}
              <span>
                {checks.supabaseUrl
                  ? 'Supabase URL configured'
                  : 'VITE_SUPABASE_URL not set'}
              </span>
            </AlertDescription>
          </Alert>

          <Alert variant={checks.supabaseKey ? 'default' : 'destructive'}>
            <AlertDescription className="flex items-center gap-2">
              {checks.supabaseKey ? (
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              ) : (
                <XCircle className="w-5 h-5" />
              )}
              <span>
                {checks.supabaseKey
                  ? 'Supabase Key configured'
                  : 'VITE_SUPABASE_PUBLISHABLE_KEY not set'}
              </span>
            </AlertDescription>
          </Alert>

          {!allGood && (
            <Alert>
              <AlertCircle className="w-4 h-4" />
              <AlertDescription className="mt-2">
                <strong>Setup Steps:</strong>
                <ol className="list-decimal ml-6 mt-2 space-y-1">
                  <li>Copy <code className="bg-muted px-1 rounded">.env.example</code> to <code className="bg-muted px-1 rounded">.env</code></li>
                  <li>Create a free Supabase account at <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-primary underline">supabase.com</a></li>
                  <li>Create a new project</li>
                  <li>Go to Settings → API</li>
                  <li>Copy your Project URL and anon key to <code className="bg-muted px-1 rounded">.env</code></li>
                  <li>Restart the dev server: <code className="bg-muted px-1 rounded">npm run dev</code></li>
                </ol>
              </AlertDescription>
            </Alert>
          )}

          {allGood && (
            <Alert>
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <AlertDescription>
                Your configuration looks good! If you're still seeing issues, check the browser console for errors.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
