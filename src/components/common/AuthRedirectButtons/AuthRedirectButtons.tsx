'use client'

import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo, type ComponentProps } from "react";

const useCurrentRedirectUrl = () => {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const search = searchParams.toString();

    return useMemo(() => {
        return search ? `${pathname}?${search}` : pathname;
    }, [pathname, search]);
};

type AuthSignInButtonProps = ComponentProps<typeof SignInButton>;
type AuthSignUpButtonProps = ComponentProps<typeof SignUpButton>;

export const AuthSignInButton = (props: AuthSignInButtonProps) => {
    const redirectUrl = useCurrentRedirectUrl();

    return (
        <SignInButton
            {...props}
            fallbackRedirectUrl={redirectUrl}
            forceRedirectUrl={redirectUrl}
            signUpFallbackRedirectUrl={redirectUrl}
            signUpForceRedirectUrl={redirectUrl}
        />
    );
};

export const AuthSignUpButton = (props: AuthSignUpButtonProps) => {
    const redirectUrl = useCurrentRedirectUrl();

    return (
        <SignUpButton
            {...props}
            fallbackRedirectUrl={redirectUrl}
            forceRedirectUrl={redirectUrl}
            signInFallbackRedirectUrl={redirectUrl}
            signInForceRedirectUrl={redirectUrl}
        />
    );
};
