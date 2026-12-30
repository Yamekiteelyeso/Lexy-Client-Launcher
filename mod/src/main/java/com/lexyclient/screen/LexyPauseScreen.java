package com.lexyclient.screen;

import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.OpenToLanScreen;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.TitleScreen;
import net.minecraft.client.gui.screen.advancement.AdvancementsScreen;
import net.minecraft.client.gui.screen.option.OptionsScreen;
import net.minecraft.client.gui.screen.StatsScreen;
import net.minecraft.client.gui.screen.world.SelectWorldScreen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;

public final class LexyPauseScreen extends Screen {
    public LexyPauseScreen() {
        super(Text.literal("Lexy Client"));
    }

    @Override
    protected void init() {
        int x = width / 2 - 105;
        int y = height / 2 - 58;
        addDrawableChild(ButtonWidget.builder(Text.literal("Back to Game"), button -> client.setScreen(null))
                .dimensions(x, y, 210, 24).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Lexy Settings"), button ->
                client.setScreen(new AppearanceScreen())).dimensions(x, y + 29, 210, 24).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Store / Mods"), button ->
                client.setScreen(new ModMenuScreen())).dimensions(x, y + 58, 210, 24).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Options"), button ->
                client.setScreen(new OptionsScreen(this, client.options))).dimensions(x, y + 87, 210, 24).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Save and Quit to Title"), button ->
                client.disconnect(new TitleScreen())).dimensions(x, y + 116, 210, 24).build());

        int bottomY = height - 34;
        addDrawableChild(ButtonWidget.builder(Text.literal("Advancements"), button -> {
            if (client.player != null) client.setScreen(new AdvancementsScreen(
                    client.player.networkHandler.getAdvancementHandler(), this));
        }).dimensions(14, bottomY, 100, 20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Statistics"), button -> {
            if (client.player != null) client.setScreen(new StatsScreen(this, client.player.getStatHandler()));
        }).dimensions(120, bottomY, 80, 20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Open World"), button ->
                client.setScreen(new SelectWorldScreen(this))).dimensions(206, bottomY, 86, 20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Open to LAN"), button ->
                client.setScreen(new OpenToLanScreen(this))).dimensions(298, bottomY, 94, 20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Folder"), button -> net.minecraft.util.Util.getOperatingSystem().open(client.runDirectory)).dimensions(width - 86, bottomY, 72, 20).build());
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0xCC090909);
        context.fill(18, 18, 23, height - 18, 0xFFE8332B);
        context.drawTextWithShadow(textRenderer, Text.literal("LEXY CLIENT"), 35, 28, 0xFFFFFFFF);
        context.drawTextWithShadow(textRenderer, Text.literal("GAME PAUSED"), 35, 43, 0xFFB46C67);
        super.render(context, mouseX, mouseY, delta);
    }
}
