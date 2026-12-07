import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { ContactSection } from "../routes/index";

const { emailJsSend } = vi.hoisted(() => ({ emailJsSend: vi.fn() }));

vi.mock("@/components/site", () => ({
  Reveal: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Scene3D: () => null,
}));
vi.mock("@/components/ui/dropdown-menu", () => ({
  AnimatedDropdownMenu: () => <input type="hidden" name="service" value="" />,
}));
vi.mock("@emailjs/browser", () => ({
  default: { send: emailJsSend },
  EmailJSResponseStatus: class EmailJSResponseStatus extends Error {},
}));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); emailJsSend.mockReset(); });

function configureEmailJs() {
  vi.stubEnv("VITE_EMAILJS_SERVICE_ID", "service_ulzf5rt");
  vi.stubEnv("VITE_EMAILJS_TEMPLATE_ID", "template_18utwpe");
  vi.stubEnv("VITE_EMAILJS_PUBLIC_KEY", "AYQ_jhIDBN_p22FRq");
}

describe("contact validation", () => {
  it("shows required field errors and blocks the request", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ContactSection />);
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
    expect(screen.getByText("Please enter your name.")).toBeInTheDocument();
    expect(screen.getByText("Please enter your email address.")).toBeInTheDocument();
    expect(screen.getByLabelText("Your name (required)")).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects whitespace names and invalid email addresses", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ContactSection />);
    fireEvent.change(screen.getByLabelText("Your name (required)"), { target: { value: "   " } });
    fireEvent.change(screen.getByLabelText("Email (required)"), { target: { value: "invalid" } });
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
    expect(screen.getByText("Please enter your name.")).toBeInTheDocument();
    expect(screen.getByText("Please enter a valid email address.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the full-screen logo loader while a valid enquiry is pending", () => {
    configureEmailJs();
    emailJsSend.mockReturnValue(new Promise(() => {}));
    render(<ContactSection />);
    fireEvent.change(screen.getByLabelText("Your name (required)"), { target: { value: "Alex" } });
    fireEvent.change(screen.getByLabelText("Email (required)"), { target: { value: "alex@example.com" } });
    fireEvent.change(screen.getByLabelText("Tell us about your project"), { target: { value: "A new website" } });
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
    expect(screen.getByRole("status")).toHaveTextContent("Sending enquiry");
    expect(screen.getByRole("status")).toHaveClass("fixed", "inset-0");
  });

  it("maps every enquiry field to EmailJS and shows success", async () => {
    configureEmailJs();
    emailJsSend.mockResolvedValue({ status: 200, text: "OK" });
    render(<ContactSection />);
    fireEvent.change(screen.getByLabelText("Your name (required)"), { target: { value: "Alex" } });
    fireEvent.change(screen.getByLabelText("Email (required)"), { target: { value: "alex@example.com" } });
    fireEvent.change(screen.getByLabelText("Company (optional)"), { target: { value: "Acme" } });
    fireEvent.change(screen.getByLabelText("Tell us about your project"), { target: { value: "A new website" } });
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));

    await waitFor(() => expect(emailJsSend).toHaveBeenCalledTimes(1));
    expect(emailJsSend.mock.calls[0]![0]).toBe("service_ulzf5rt");
    expect(emailJsSend.mock.calls[0]![1]).toBe("template_18utwpe");
    expect(emailJsSend.mock.calls[0]![2]).toMatchObject({
      to_email: "info.quadtricks@gmail.com",
      subject: "New Project Enquiry – Alex",
      from_name: "Alex",
      from_email: "alex@example.com",
      company: "Acme",
      service: "Not sure yet",
      message: "A new website",
    });
    expect(emailJsSend.mock.calls[0]![3]).toMatchObject({ publicKey: "AYQ_jhIDBN_p22FRq" });
    expect(await screen.findByRole("dialog")).toHaveTextContent("Enquiry sent");
  });

  it("shows a useful error when EmailJS rejects the enquiry", async () => {
    configureEmailJs();
    emailJsSend.mockRejectedValue(new Error("Bad request"));
    render(<ContactSection />);
    fireEvent.change(screen.getByLabelText("Your name (required)"), { target: { value: "Alex" } });
    fireEvent.change(screen.getByLabelText("Email (required)"), { target: { value: "alex@example.com" } });
    fireEvent.change(screen.getByLabelText("Tell us about your project"), { target: { value: "A new website" } });
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't send your enquiry");
  });
});
