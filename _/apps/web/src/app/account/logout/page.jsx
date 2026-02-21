"use client";

import { useEffect } from "react";
import useAuth from "@/utils/useAuth";

function MainComponent() {
  const { signOut } = useAuth();

  useEffect(() => {
    const handleSignOut = async () => {
      await signOut({
        callbackUrl: "/account/signin",
        redirect: true,
      });
    };
    handleSignOut();
  }, [signOut]);

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#0F172A] p-4 font-inter">
      <div className="w-full max-w-md rounded-2xl bg-[#1E293B] p-8 shadow-2xl border border-slate-700 text-center">
        <h1 className="mb-4 text-2xl font-bold text-white">
          Signing you out...
        </h1>
        <div className="flex justify-center">
          <div className="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    </div>
  );
}

export default MainComponent;
