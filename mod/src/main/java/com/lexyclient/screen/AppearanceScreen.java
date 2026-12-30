package com.lexyclient.screen;

import com.lexyclient.LexyClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.client.util.InputUtil;
import net.minecraft.text.Text;
import org.lwjgl.glfw.GLFW;

public final class AppearanceScreen extends Screen {
    private boolean listeningForKey;

    public AppearanceScreen() {
        super(Text.literal("Lexy Appearance"));
    }

    @Override
    protected void init() {
        int x = width / 2 - 130;
        int y = height / 2 - 75;
        addDrawableChild(ButtonWidget.builder(styleLabel("Menú principal", LexyClient.CONFIG.titleStyle), button -> {
            LexyClient.CONFIG.titleStyle = flip(LexyClient.CONFIG.titleStyle);
            LexyClient.saveConfig();
            client.setScreen(new AppearanceScreen());
        }).dimensions(x, y, 260, 25).build());
        addDrawableChild(ButtonWidget.builder(styleLabel("Menú de pausa", LexyClient.CONFIG.pauseStyle), button -> {
            LexyClient.CONFIG.pauseStyle = flip(LexyClient.CONFIG.pauseStyle);
            LexyClient.saveConfig();
            client.setScreen(new AppearanceScreen());
        }).dimensions(x, y + 32, 260, 25).build());
        addDrawableChild(ButtonWidget.builder(styleLabel("HUD", LexyClient.CONFIG.hudStyle), button -> {
            LexyClient.CONFIG.hudStyle = flip(LexyClient.CONFIG.hudStyle);
            LexyClient.saveConfig();
            client.setScreen(new AppearanceScreen());
        }).dimensions(x, y + 64, 260, 25).build());
        addDrawableChild(ButtonWidget.builder(Text.literal(keyButtonLabel()), button -> {
            listeningForKey = true;
            button.setMessage(Text.literal("Presiona una tecla..."));
        }).dimensions(x, y + 96, 260, 25).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Volver"), button ->
                client.setScreen(new ModMenuScreen())).dimensions(x, y + 135, 260, 22).build());
    }

    private static String flip(String style) {
        return "CUSTOM".equalsIgnoreCase(style) ? "VANILLA" : "CUSTOM";
    }

    private static Text styleLabel(String label, String value) {
        return Text.literal(label + ": " + ("CUSTOM".equalsIgnoreCase(value) ? "Lexy Client" : "Vanilla"));
    }

    private static String keyButtonLabel() {
        return "Tecla del menú: " + LexyClient.MENU_KEY.getBoundKeyLocalizedText().getString() + " (cambiar)";
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (listeningForKey) {
            if (keyCode == GLFW.GLFW_KEY_ESCAPE) {
                listeningForKey = false;
                client.setScreen(new AppearanceScreen());
                return true;
            }
            LexyClient.MENU_KEY.setBoundKey(InputUtil.fromKeyCode(keyCode, scanCode));
            client.options.write();
            listeningForKey = false;
            client.setScreen(new AppearanceScreen());
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0xFF0B0B0B);
        context.drawCenteredTextWithShadow(textRenderer, Text.literal("APARIENCIA"), width / 2, height / 2 - 112, 0xFFFFFFFF);
        context.drawCenteredTextWithShadow(textRenderer, Text.literal("Cada pantalla puede usar Lexy o la interfaz vanilla."),
                width / 2, height / 2 - 96, 0xFF888888);
        super.render(context, mouseX, mouseY, delta);
    }
}
