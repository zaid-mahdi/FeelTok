// Unit tests for the input checks in src/utils/validation.js (sign up, login,
// posts, invite codes and Account settings). Run with: npm test
import {
  validateEmail,
  validateLogin,
  validateSignUp,
  countWords,
  validatePost,
  normalizeInviteCode,
  validateInviteCode,
  validateAccountChanges,
} from "../../src/utils/validation";

describe("Login", () => {
  test("an empty email is refused", () => {
    expect(validateEmail("   ")).toBe("Please enter your email.");
  });

  test("an empty password is refused", () => {
    expect(validateLogin("maya@test.com", "")).toBe("Please enter your password.");
  });

  test("a filled email and password are accepted", () => {
    expect(validateLogin("maya@test.com", "secret1")).toBeNull();
  });
});

describe("Sign up", () => {
  test("a valid sign up is accepted", () => {
    expect(validateSignUp("maya@test.com", "maya_22", "secret1", "secret1")).toBeNull();
  });

  test("a username shorter than 3 characters is refused", () => {
    expect(validateSignUp("maya@test.com", "ma", "secret1", "secret1")).toBe(
      "Username must be 3 to 20 characters.",
    );
  });

  test("a username longer than 20 characters is refused", () => {
    expect(validateSignUp("maya@test.com", "a".repeat(21), "secret1", "secret1")).toBe(
      "Username must be 3 to 20 characters.",
    );
  });

  test("capital letters and symbols in a username are refused", () => {
    const message = "Username can only have lowercase letters, numbers and underscores.";
    expect(validateSignUp("maya@test.com", "Maya", "secret1", "secret1")).toBe(message);
    expect(validateSignUp("maya@test.com", "maya.k", "secret1", "secret1")).toBe(message);
  });

  test("a password shorter than 6 characters is refused", () => {
    expect(validateSignUp("maya@test.com", "maya", "12345", "12345")).toBe(
      "Password must be at least 6 characters.",
    );
  });

  test("passwords that don't match are refused", () => {
    expect(validateSignUp("maya@test.com", "maya", "secret1", "secret2")).toBe(
      "The passwords don't match.",
    );
  });
});

describe("Posts", () => {
  test("words are counted, ignoring extra spaces", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("   ")).toBe(0);
    expect(countWords("  feeling   great today ")).toBe(3);
  });

  test("a post needs a post type and text", () => {
    expect(validatePost("", null)).toBe("Pick a post type and write something to post");
    expect(validatePost("Hello", null)).toBe("Pick a post type to post");
    expect(validatePost("   ", "gratitude")).toBe("Write something to post");
  });

  test("a post of exactly 500 words is accepted", () => {
    expect(validatePost("word ".repeat(500), "love")).toBeNull();
  });

  test("a post over 500 words is refused", () => {
    expect(validatePost("word ".repeat(501), "love")).toBe("Your post is over 500 words");
  });
});

describe("Invite codes", () => {
  test("a typed code is turned into capitals without spaces or signs", () => {
    expect(normalizeInviteCode(" ab-12 cd ")).toBe("AB12CD");
  });

  test("a code must have 6 characters", () => {
    expect(validateInviteCode("ABC")).toBe("Enter the 6-character code.");
  });

  test("a code with look-alike characters (O, 0, I, 1) can't exist", () => {
    expect(validateInviteCode("MAYA20")).toBe("This code doesn't exist. Check it and try again.");
  });

  test("a well-formed code is accepted", () => {
    expect(validateInviteCode("MAYA22")).toBeNull();
  });
});

describe("Account settings", () => {
  const noChanges = { username: null, email: null, newPassword: null, currentPassword: null };

  test("saving with nothing changed is accepted", () => {
    expect(validateAccountChanges(noChanges)).toBeNull();
  });

  test("a new username follows the sign up rules", () => {
    expect(validateAccountChanges({ ...noChanges, username: "Bad Name" })).toBe(
      "Username can only have lowercase letters, numbers and underscores.",
    );
  });

  test("a new password shorter than 6 characters is refused", () => {
    expect(
      validateAccountChanges({ ...noChanges, newPassword: "123", currentPassword: "old123" }),
    ).toBe("Password must be at least 6 characters.");
  });

  test("changing the email needs the current password", () => {
    expect(
      validateAccountChanges({ ...noChanges, email: "new@test.com", currentPassword: "" }),
    ).toBe("Enter your current password to change your email or password.");
  });
});
