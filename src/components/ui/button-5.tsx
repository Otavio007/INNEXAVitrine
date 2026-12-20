import { Platform } from "react-native";
import { Button } from "../../ui/theme";

export function SignupButton({
  children,
  onPress,
}: {
  children: string;
  onPress: () => void;
}) {
  if (Platform.OS !== "web") {
    return (
      <Button variant="coral" onPress={onPress}>
        {children}
      </Button>
    );
  }

  return (
    <button type="button" className="signup-button" onClick={onPress}>
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

export const signupButtonStyles = `
.signup-button {
  position: relative;
  align-self: flex-start;
  overflow: hidden;
  box-sizing: border-box;
  max-width: 100%;
  min-height: 42px;
  padding: 10px 22px;
  border: 1px solid #14213D44;
  border-radius: 100px;
  background: #F25C54;
  color: #14213D;
  font: 600 14px/1.4 system-ui, sans-serif;
  text-align: center;
  cursor: pointer;
}
.signup-button span {
  display: block;
  transition: transform .3s ease, opacity .3s ease, border-radius .3s ease;
}
.signup-button span[aria-hidden] {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding-inline: 22px;
  background: #14213D;
  color: #F4EDE0;
  border-radius: 100px;
  transform: translateY(100%);
  opacity: 0;
}
.signup-button:is(:hover,:focus-visible,:active) span:first-child {
  transform: translateY(-48px);
  opacity: 0;
}
.signup-button:is(:hover,:focus-visible,:active) span[aria-hidden] {
  transform: translateY(0);
  opacity: 1;
  border-radius: 0;
}
.signup-button:focus-visible { outline: 3px solid #14213D; outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) {
  .signup-button span { transition: none; }
}
`;
