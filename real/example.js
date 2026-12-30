// Worked example (not a test bug). https://github.com/moment/luxon/issues/1403
// screen(env, lib): lines of text for one clinic screen. lib() loads the tool, lib("sub/path") a file inside it.
exports.screen = (env, lib) => {
  const { Duration, Settings } = lib(); Settings.defaultLocale = env.locale;
  const open = Duration.fromObject({ hours: 9, minutes: 30 }).toISOTime({ suppressMilliseconds: true, suppressSeconds: true });
  return ["Export opening hours", `Time zone: ${env.timezone}`, `File written: opens=${open}`, "Status sent to partner system"];
};
