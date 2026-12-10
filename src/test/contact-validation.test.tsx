import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { ContactSection } from "../routes/index";

vi.mock("@/components/site", () => ({
  Reveal: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Scene3D: () => null,
}));
vi.mock("@/components/ui/dropdown-menu", () => ({
  AnimatedDropdownMenu: () => <input type="hidden" name="service" value="" />,
}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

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
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));
    render(<ContactSection />);
    fireEvent.change(screen.getByLabelText("Your name (required)"), { target: { value: "Alex" } });
    fireEvent.change(screen.getByLabelText("Email (required)"), { target: { value: "alex@example.com" } });
    fireEvent.change(screen.getByLabelText("Tell us about your project"), { target: { value: "A new website" } });
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
    expect(screen.getByRole("status")).toHaveTextContent("Sending enquiry");
    expect(screen.getByRole("status")).toHaveClass("fixed", "inset-0");
  });

  it("posts every enquiry field to the server route and shows success", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{"ok":true}', { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<ContactSection />);
    fireEvent.change(screen.getByLabelText("Your name (required)"), { target: { value: "Alex" } });
    fireEvent.change(screen.getByLabelText("Email (required)"), { target: { value: "alex@example.com" } });
    fireEvent.change(screen.getByLabelText("Company (optional)"), { target: { value: "Acme" } });
    fireEvent.change(screen.getByLabelText("Tell us about your project"), { target: { value: "A new website" } });
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/enquiry");
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({
      name: "Alex",
      email: "alex@example.com",
      company: "Acme",
      service: "",
      message: "A new website",
      website: "",
    });
    expect(await screen.findByRole("dialog")).toHaveTextContent("Enquiry sent");
  });

  it("shows a useful error when the server cannot send the enquiry", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response('{"ok":false}', { status: 502 })));
    render(<ContactSection />);
    fireEvent.change(screen.getByLabelText("Your name (required)"), { target: { value: "Alex" } });
    fireEvent.change(screen.getByLabelText("Email (required)"), { target: { value: "alex@example.com" } });
    fireEvent.change(screen.getByLabelText("Tell us about your project"), { target: { value: "A new website" } });
    fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't send your enquiry");
  });
});
