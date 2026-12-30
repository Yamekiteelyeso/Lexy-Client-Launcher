package com.lexyclient.screen;

import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerScreen;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.option.OptionsScreen;
import net.minecraft.client.gui.screen.world.SelectWorldScreen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;

public final class LexyTitleScreen extends Screen {
    public LexyTitleScreen() {
        super(Text.literal("Lexy Client"));
    }

    @Override
    protected void init() {
        int x = width / 2 - 95;
        int y = height / 2 - 42;
        addDrawableChild(ButtonWidget.builder(Text.literal("Singleplayer"),
                button -> client.setScreen(new SelectWorldScreen(this))).dimensions(x, y, 190, 25).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Multiplayer"),
                button -> client.setScreen(new MultiplayerScreen(this))).dimensions(x, y + 31, 190, 25).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Cosmetics"),
                button -> client.setScreen(new ModMenuScreen("Visual"))).dimensions(x, y + 62, 190, 25).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Screenshots / Folder"),
                button -> net.minecraft.util.Util.getOperatingSystem().open(client.runDirectory)).dimensions(x, y + 93, 190, 25).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("STORE / Mods"),
                button -> client.setScreen(new ModMenuScreen())).dimensions(x, y + 129, 190, 25).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Options"),
                button -> client.setScreen(new OptionsScreen(this, client.options))).dimensions(x, y + 160, 190, 22).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Quit Game"),
                button -> client.scheduleStop()).dimensions(x, height - 42, 190, 20).build());
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0xFF090909);
        context.fill(0, 0, width, height, 0x221A0808);
        context.fill(18, 18, 23, height - 18, 0xFFE8332B);
        context.drawTextWithShadow(textRenderer, Text.literal("L"), 34, 29, 0xFFE8332B);
        context.drawTextWithShadow(textRenderer, Text.literal("LEXY CLIENT"), 51, 30, 0xFFFFFFFF);
        context.drawTextWithShadow(textRenderer, Text.literal("MINECRAFT 1.21.4  ·  FABRIC"), 35, 49, 0xFF888888);
        context.drawCenteredTextWithShadow(textRenderer, Text.literal("LEXY CLIENT"), width / 2, height / 2 - 92, 0xFFFFFFFF);
        context.drawCenteredTextWithShadow(textRenderer, Text.literal("A CLEANER WAY TO PLAY"), width / 2, height / 2 - 77, 0xFFB46C67);
        super.render(context, mouseX, mouseY, delta);
    }
}
