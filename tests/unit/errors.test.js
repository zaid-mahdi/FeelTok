// Unit tests for friendlyError() in src/utils/errors.js: Firebase and app
// error codes become messages users can understand. Run with: npm test
import {
  friendlyError,
  createAppError,
  USERNAME_TAKEN_CODE,
  ACCOUNT_BLOCKED_CODE,
} from "../../src/utils/errors";

describe("Friendly error messages", () => {
  test("a wrong password doesn't say whether the email exists", () => {
    expect(friendlyError({ code: "auth/wrong-password" })).toBe("Wrong email or password.");
    expect(friendlyError({ code: "auth/user-not-found" })).toBe("Wrong email or password.");
  });

  test("no internet gives a clear message", () => {
    expect(friendlyError({ code: "auth/network-request-failed" })).toBe(
      "No internet connection. Please check it and try again.",
    );
  });

  test("the app's own errors have their own messages", () => {
    expect(friendlyError(createAppError(USERNAME_TAKEN_CODE))).toBe(
      "This username is already taken.",
    );
    expect(friendlyError(createAppError(ACCOUNT_BLOCKED_CODE))).toBe(
      "This account has been blocked by an admin. You can't log in with it.",
    );
  });

  test("an unknown error or no error gives a general message", () => {
    expect(friendlyError({ code: "something-new" })).toBe("Something went wrong. Please try again.");
    expect(friendlyError(undefined)).toBe("Something went wrong. Please try again.");
  });
});
