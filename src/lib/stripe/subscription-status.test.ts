import { getSubscriptionAction } from "@/src/lib/stripe/subscription-status";

describe("getSubscriptionAction", () => {
    it("keeps the paid plan for active, trialing and past_due subscriptions", () => {
        expect(getSubscriptionAction("active")).toBe("sync");
        expect(getSubscriptionAction("trialing")).toBe("sync");
        expect(getSubscriptionAction("past_due")).toBe("sync");
    });

    it("moves ended subscriptions back to the free plan", () => {
        expect(getSubscriptionAction("canceled")).toBe("free");
        expect(getSubscriptionAction("unpaid")).toBe("free");
        expect(getSubscriptionAction("incomplete_expired")).toBe("free");
    });

    it("ignores subscriptions that are not usable yet", () => {
        expect(getSubscriptionAction("incomplete")).toBe("ignore");
        expect(getSubscriptionAction("paused")).toBe("ignore");
    });
});
