-- Add DELETE policy so expired greetings can be removed by the cleanup function
CREATE POLICY "Service role can delete greetings"
ON public.greetings
FOR DELETE
TO service_role
USING (true);
