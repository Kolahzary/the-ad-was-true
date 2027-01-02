// Our browsers have no window, but where DISPLAY is set each of them asks that window server before it draws anything. Under Windows (WSL) it lets in
// one at a time and sometimes doesn't answer for a minute: every canvas waited for it, and visits turned red. Whatever starts a browser loads this.
delete process.env.DISPLAY;
