import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { createClient } from "@/src/lib/supabase/client";
import { PROJECT_NAME } from "@/src/constants";
import { AuthCard } from "./auth/auth-card";
import { AuthLayout } from "./auth/auth-layout";
import { GoogleAuthbutton } from "./auth/google-auth-button";
import { PasswordInput } from "./auth/password-input";
import { BrandLogo } from "./brand/brand-logo";
import { DashboardFrame } from "./dashboard/dashboard-frame";
import { getPlan } from "./dashboard/plan";
import { SidebarFooter } from "./dashboard/sidebar-footer";

jest.mock("@/src/lib/supabase/client", () => ({ createClient: jest.fn() }));
jest.mock("@/src/app/(landing)/_components/landing-background", () => ({ LandingBackground: () => null }));
jest.mock("@/src/app/(landing)/_components/motion/cosmic-background", () => ({ CosmicBackground: () => null }));
jest.mock("@/src/app/(landing)/_components/motion/reveal", () => ({
  Reveal: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
jest.mock("@/src/app/(landing)/_components/motion/scramble-text", () => ({
  ScrambleText: ({ text }: { text: string }) => <h1>{text}</h1>,
}));
jest.mock("@/src/components/ui/theme-toggle", () => ({ ModeToggle: () => null }));
jest.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("./dashboard/sidebar", () => ({
  AppSidebar: (p: { mobileOpen: boolean; collapsed: boolean }) => (
    <aside>{`mobile:${p.mobileOpen} collapsed:${p.collapsed}`}</aside>
  ),
}));
jest.mock("./dashboard/dashboard-topbar", () => ({
  DashboardTopbar: (p: { onToggleCollapsed: () => void; onOpenMobileNav: () => void; planType: string }) => (
    <div>
      {p.planType}
      <button onClick={p.onToggleCollapsed}>collapse</button>
      <button onClick={p.onOpenMobileNav}>menu</button>
    </div>
  ),
}));

describe("auth pieces", () => {
  it("AuthCard and AuthLayout render their content", () => {
    render(
      <AuthLayout title="Sign in" description="Welcome">
        <AuthCard>form</AuthCard>
      </AuthLayout>,
    );
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByText("Welcome")).toBeInTheDocument();
    expect(screen.getByText("form")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  });

  it("Google button starts OAuth with the callback URL", () => {
    const signInWithOAuth = jest.fn().mockResolvedValue({});
    jest.mocked(createClient).mockReturnValue({ auth: { signInWithOAuth } } as never);
    render(<GoogleAuthbutton label="Continue" />);
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback` },
    });
  });

  it("PasswordInput shows and hides the value and forwards its ref", () => {
    const ref = createRef<HTMLInputElement>();
    render(<PasswordInput ref={ref} aria-label="Secret" />);
    expect(ref.current).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(ref.current).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(ref.current).toHaveAttribute("type", "password");
  });
});

describe("brand and dashboard pieces", () => {
  it("BrandLogo names itself by text or by image alt", () => {
    const { rerender } = render(<BrandLogo />);
    expect(screen.getByText(PROJECT_NAME)).toBeInTheDocument();
    rerender(<BrandLogo showName={false} />);
    expect(screen.getAllByAltText(PROJECT_NAME)).toHaveLength(2);
  });

  it.each([
    ["free", "Free", false],
    ["pro", "Pro", true],
    ["pro_plus", "Pro+", true],
    ["unknown", "Free", false],
  ])("getPlan(%s)", (type, label, hasIcon) => {
    expect(getPlan(type).label).toBe(label);
    expect(Boolean(getPlan(type).icon)).toBe(hasIcon);
  });

  it("SidebarFooter shows credits and clamps the progress value", () => {
    const { rerender } = render(<SidebarFooter creditsLeft={-2} creditsAllowed={50} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
    rerender(<SidebarFooter creditsLeft={5} creditsAllowed={50} collapsed />);
    expect(screen.getByTitle("5 / 50 Credits")).toBeInTheDocument();
  });

  it("DashboardFrame remembers collapse and opens the mobile menu", () => {
    localStorage.clear();
    render(
      <DashboardFrame
        user={{ id: "u", email: undefined, fullName: "A", avatarUrl: "" }}
        subscription={undefined}
        workspaces={[]}
      >
        page
      </DashboardFrame>,
    );
    expect(screen.getByText("free")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "collapse" }));
    fireEvent.click(screen.getByRole("button", { name: "menu" }));
    expect(screen.getByRole("complementary")).toHaveTextContent("mobile:true collapsed:true");
    expect(localStorage.getItem("samkash:sidebar-collapsed")).toBe("1");
  });
});
