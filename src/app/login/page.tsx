'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { useAuth, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Define a simple SVG for Google Icon
const GoogleIcon = () => (
    <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48">
        <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C12.955 4 4 12.955 4 24s8.955 20 20 20s20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
        <path fill="#FF3D00" d="m6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4C16.318 4 9.656 8.337 6.306 14.691z" />
        <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.222 0-9.612-3.512-11.283-8.192l-6.6 5.319A19.904 19.904 0 0 0 24 44z" />
        <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C42.022 35.158 44 30.024 44 24c0-1.341-.138-2.65-.389-3.917z" />
    </svg>
);


export default function LoginPage() {
    const auth = useAuth();
    const { user, loading } = useUser();
    const router = useRouter();
    const [isSigningIn, setIsSigningIn] = useState(false);
    const [isSyncingSession, setIsSyncingSession] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (loading || !user) {
            return;
        }

        // Do not depend on isSyncingSession here: flipping the flag must not
        // cancel this effect before its own successful redirect can finish.
        let cancelled = false;

        const syncSession = async () => {
            setIsSyncingSession(true);
            try {
                const idToken = await user.getIdToken();
                const response = await fetch('/api/auth/session', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ idToken }),
                });

                if (!response.ok) {
                    throw new Error('Could not create a server session.');
                }

                if (!cancelled) {
                    router.replace('/');
                }
            } catch (error) {
                console.error('Error syncing server session:', error);
                if (!cancelled) {
                    if (auth) {
                        await auth.signOut();
                    }
                    toast({
                        variant: 'destructive',
                        title: 'Session Sync Failed',
                        description: 'Sign-in succeeded, but the secure server session could not be created.',
                    });
                    setIsSigningIn(false);
                    setIsSyncingSession(false);
                }
            }
        };

        void syncSession();

        return () => {
            cancelled = true;
        };
    }, [auth, user, loading, router, toast]);

    const handleGoogleSignIn = async () => {
        if (!auth || isSigningIn) return;
        const provider = new GoogleAuthProvider();
        setIsSigningIn(true);
        try {
            await signInWithPopup(auth, provider);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Could not sign in with Google. Please try again.';
            console.error('Error during Google sign-in:', error);
            toast({
                variant: 'destructive',
                title: 'Sign-In Failed',
                description: message,
            });
            setIsSigningIn(false); // Allow user to try again on error
        }
    };

    if (loading || user || isSigningIn || isSyncingSession) {
        return (
            <div className="ops-login flex min-h-screen w-full items-center justify-center px-4">
                <Loader2 className="h-12 w-12 animate-spin text-cyan-300" />
            </div>
        );
    }

    return (
        <div className="ops-login flex min-h-screen w-full items-center justify-center px-4">
            <Card className="ops-login-card w-full max-w-[440px] border-slate-700 shadow-2xl">
                <CardHeader className="text-center">
                    <div className="mx-auto mb-4 flex flex-col items-center gap-2">
                        <Image src="/nexusena-x.svg" width={64} height={64} alt="" aria-hidden="true" unoptimized />
                        <Image src="/nexusena-wordmark.svg" width={180} height={54} alt="NEXUSENA" unoptimized />
                    </div>
                    <CardTitle className="text-2xl text-slate-50">Ops-Copilot</CardTitle>
                    <CardDescription className="text-slate-300">
                        Sign in to access the operator dashboard, or review the public industrial data science case study.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    <Button onClick={handleGoogleSignIn} className="w-full" variant="outline" disabled={isSigningIn || !auth}>
                         {isSigningIn || isSyncingSession ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                         ) : (
                            <GoogleIcon />
                         )}
                        {isSigningIn || isSyncingSession ? 'Signing In...' : 'Sign in with Google'}
                    </Button>
                    <Button asChild className="w-full" variant="ghost">
                        <Link href="/case-study">View public case study</Link>
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
