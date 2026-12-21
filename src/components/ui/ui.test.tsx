import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import * as AD from "./alert-dialog";
import * as AV from "./avatar";
import { Badge } from "./badge";
import { Button } from "./button";
import * as D from "./dialog";
import * as DM from "./dropdown-menu";
import * as F from "./field";
import { Input } from "./input";
import { Label } from "./label";
import * as P from "./popover";
import { Separator } from "./separator";
import * as S from "./sheet";
import { Skeleton } from "./skeleton";
import { Toaster } from "./sonner";
import { ThemeProvider } from "./theme-provider";
import { ModeToggle } from "./theme-toggle";

jest.mock("next-themes", () => ({
  useTheme: jest.fn(() => ({ resolvedTheme: "dark", setTheme: jest.fn() })),
  ThemeProvider: ({ children }: { children: React.ReactNode }) => <div data-testid="theme">{children}</div>,
}));

const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));

describe("basic ui", () => {
  it("Button handles clicks and disabled state", () => {
    const onClick = jest.fn();
    const { rerender } = render(<Button onClick={onClick}>Go</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    rerender(<Button onClick={onClick} disabled>Go</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("Input and Label are linked", async () => {
    render(<><Label htmlFor="n">Name</Label><Input id="n" /></>);
    await userEvent.type(screen.getByLabelText("Name"), "Asha");
    expect(screen.getByLabelText("Name")).toHaveValue("Asha");
  });

  it("Badge, Skeleton, Separator and Avatar render", () => {
    render(
      <>
        <Badge variant="outline">New</Badge>
        <Skeleton data-testid="sk" />
        <Separator orientation="vertical" />
        <AV.AvatarGroup>
          <AV.Avatar size="lg">
            <AV.AvatarImage src="x.png" alt="x" />
            <AV.AvatarFallback>AR</AV.AvatarFallback>
            <AV.AvatarBadge />
          </AV.Avatar>
          <AV.AvatarGroupCount>+2</AV.AvatarGroupCount>
        </AV.AvatarGroup>
      </>,
    );
    expect(screen.getByText("New")).toHaveAttribute("data-slot", "badge");
    expect(screen.getByTestId("sk")).toHaveAttribute("data-slot", "skeleton");
    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
    expect(screen.getByText("AR")).toBeInTheDocument();
    expect(screen.getByText("+2")).toBeInTheDocument();
  });

  it("Field parts render and FieldError handles each case", () => {
    const { rerender, container } = render(
      <F.FieldSet>
        <F.FieldLegend>Legend</F.FieldLegend>
        <F.FieldGroup>
          <F.Field>
            <F.FieldLabel>Label</F.FieldLabel>
            <F.FieldContent>
              <F.FieldTitle>Title</F.FieldTitle>
              <F.FieldDescription>Help</F.FieldDescription>
            </F.FieldContent>
          </F.Field>
          <F.FieldSeparator>or</F.FieldSeparator>
        </F.FieldGroup>
      </F.FieldSet>,
    );
    for (const text of ["Legend", "Label", "Title", "Help", "or"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    rerender(<F.FieldError errors={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<F.FieldError errors={[{ message: "A" }, { message: "A" }]} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/^A$/);
    rerender(<F.FieldError errors={[{ message: "A" }, { message: "B" }]} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    rerender(<F.FieldError>Own</F.FieldError>);
    expect(screen.getByRole("alert")).toHaveTextContent("Own");
  });
});

describe("overlays", () => {
  it("Dialog opens and closes", async () => {
    render(
      <D.Dialog>
        <D.DialogTrigger>Open</D.DialogTrigger>
        <D.DialogContent>
          <D.DialogHeader>
            <D.DialogTitle>Heading</D.DialogTitle>
            <D.DialogDescription>About</D.DialogDescription>
          </D.DialogHeader>
          <D.DialogFooter showCloseButton />
        </D.DialogContent>
      </D.Dialog>,
    );
    await click("Open");
    expect(screen.getByRole("dialog", { name: "Heading" })).toHaveAccessibleDescription("About");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("Sheet opens and closes with its X button", async () => {
    render(
      <S.Sheet>
        <S.SheetTrigger>Open</S.SheetTrigger>
        <S.SheetContent side="left">
          <S.SheetHeader>
            <S.SheetTitle>Menu</S.SheetTitle>
            <S.SheetDescription>Links</S.SheetDescription>
          </S.SheetHeader>
          <S.SheetFooter>foot</S.SheetFooter>
        </S.SheetContent>
      </S.Sheet>,
    );
    await click("Open");
    expect(screen.getByRole("dialog", { name: "Menu" })).toHaveAttribute("data-side", "left");
    await click("Close");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("AlertDialog runs the action and Cancel closes it", async () => {
    const onDelete = jest.fn();
    render(
      <AD.AlertDialog>
        <AD.AlertDialogTrigger>Open</AD.AlertDialogTrigger>
        <AD.AlertDialogContent>
          <AD.AlertDialogHeader>
            <AD.AlertDialogMedia>!</AD.AlertDialogMedia>
            <AD.AlertDialogTitle>Sure?</AD.AlertDialogTitle>
            <AD.AlertDialogDescription>Gone forever</AD.AlertDialogDescription>
          </AD.AlertDialogHeader>
          <AD.AlertDialogFooter>
            <AD.AlertDialogCancel>Keep</AD.AlertDialogCancel>
            <AD.AlertDialogAction onClick={onDelete}>Delete</AD.AlertDialogAction>
          </AD.AlertDialogFooter>
        </AD.AlertDialogContent>
      </AD.AlertDialog>,
    );
    await click("Open");
    await click("Delete");
    expect(onDelete).toHaveBeenCalled();
    await click("Keep");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });

  it("Popover shows its content", async () => {
    render(
      <P.Popover>
        <P.PopoverTrigger>Open</P.PopoverTrigger>
        <P.PopoverContent>
          <P.PopoverHeader>
            <P.PopoverTitle>Info</P.PopoverTitle>
            <P.PopoverDescription>More</P.PopoverDescription>
          </P.PopoverHeader>
        </P.PopoverContent>
      </P.Popover>,
    );
    await click("Open");
    expect(await screen.findByText("More")).toBeInTheDocument();
  });

  it("DropdownMenu supports items, checkbox and radio", async () => {
    const onItem = jest.fn();
    const onCheck = jest.fn();
    render(
      <DM.DropdownMenu>
        <DM.DropdownMenuTrigger>Open</DM.DropdownMenuTrigger>
        <DM.DropdownMenuContent>
          <DM.DropdownMenuGroup>
            <DM.DropdownMenuLabel>Label</DM.DropdownMenuLabel>
            <DM.DropdownMenuItem onClick={onItem}>
              Item<DM.DropdownMenuShortcut>K</DM.DropdownMenuShortcut>
            </DM.DropdownMenuItem>
          </DM.DropdownMenuGroup>
          <DM.DropdownMenuSeparator />
          <DM.DropdownMenuCheckboxItem onCheckedChange={onCheck}>Check</DM.DropdownMenuCheckboxItem>
          <DM.DropdownMenuRadioGroup value="a">
            <DM.DropdownMenuRadioItem value="a">Radio</DM.DropdownMenuRadioItem>
          </DM.DropdownMenuRadioGroup>
          <DM.DropdownMenuSub>
            <DM.DropdownMenuSubTrigger>More</DM.DropdownMenuSubTrigger>
            <DM.DropdownMenuSubContent>sub</DM.DropdownMenuSubContent>
          </DM.DropdownMenuSub>
        </DM.DropdownMenuContent>
      </DM.DropdownMenu>,
    );
    await click("Open");
    expect(await screen.findByRole("menuitemradio", { name: "Radio" })).toBeChecked();
    await userEvent.click(screen.getByRole("menuitemcheckbox", { name: "Check" }));
    expect(onCheck).toHaveBeenCalledWith(true, expect.anything());
    await userEvent.click(screen.getByRole("menuitem", { name: /Item/ }));
    expect(onItem).toHaveBeenCalled();
  });
});

describe("theme and toasts", () => {
  it("ModeToggle sets each theme", async () => {
    const setTheme = jest.fn();
    jest.mocked(useTheme).mockReturnValue({ setTheme } as never);
    render(<ModeToggle />);
    for (const [label, value] of [["Light", "light"], ["Dark", "dark"], ["System", "system"]]) {
      await click("Toggle theme");
      await userEvent.click(await screen.findByRole("menuitem", { name: label }));
      expect(setTheme).toHaveBeenLastCalledWith(value);
    }
  });

  it("ThemeProvider passes children through", () => {
    render(<ThemeProvider>child</ThemeProvider>);
    expect(screen.getByTestId("theme")).toHaveTextContent("child");
  });

  it("Toaster displays a toast", async () => {
    window.matchMedia = jest.fn().mockReturnValue({
      matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn(),
    });
    render(<Toaster />);
    toast("Saved!");
    expect(await screen.findByText("Saved!")).toBeInTheDocument();
  });
});
