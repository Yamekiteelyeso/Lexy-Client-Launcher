package com.lexyclient.screen;

import com.lexyclient.LexyClient;
import com.lexyclient.module.ClientModule;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.client.gui.widget.TextFieldWidget;
import net.minecraft.text.Text;

import java.util.Locale;

public final class ModMenuScreen extends Screen {
    private final String category;
    private String filter = "";
    private TextFieldWidget search;

    public ModMenuScreen() { this("All", ""); }
    public ModMenuScreen(String category) { this(category, ""); }

    private ModMenuScreen(String category, String filter) {
        super(Text.literal("Lexy Modules"));
        this.category = category;
        this.filter = filter;
    }

    @Override
    protected void init() {
        int left = width / 2 - 235;
        int top = 40;
        search = new TextFieldWidget(textRenderer, left + 6, top + 31, 250, 20, Text.literal("Search"));
        search.setPlaceholder(Text.literal("Buscar módulo y pulsa Enter"));
        search.setText(filter);
        addDrawableChild(search);

        String[] tabs = {"All", "New", "HUD", "PvP", "Visual", "Utility"};
        int tabX = left + 265;
        for (int i = 0; i < tabs.length; i++) {
            String tab = tabs[i];
            addDrawableChild(ButtonWidget.builder(Text.literal(tab), button ->
                    client.setScreen(new ModMenuScreen(tab, filter))).dimensions(tabX + i * 66, top + 31, 62, 20).build());
        }

        int row = 0;
        for (ClientModule module : LexyClient.MODULES.getModules()) {
            if (!matches(module)) continue;
            int y = 105 + row * 34;
            if (y > height - 48) break;
            addDrawableChild(ButtonWidget.builder(Text.literal(module.enabled() ? "Enabled" : "Disabled"), button -> {
                LexyClient.MODULES.setEnabled(module.id(), !module.enabled());
                client.setScreen(new ModMenuScreen(category, filter));
            }).dimensions(left + 330, y, 78, 22).build());
            addDrawableChild(ButtonWidget.builder(Text.literal(module.options().favorite ? "♥" : "♡"), button -> {
                LexyClient.MODULES.toggleFavorite(module.id());
                client.setScreen(new ModMenuScreen(category, filter));
            }).dimensions(left + 412, y, 25, 22).build());
            addDrawableChild(ButtonWidget.builder(Text.literal("⚙"), button ->
                    client.setScreen(new ModuleConfigScreen(module.id()))).dimensions(left + 442, y, 25, 22).build());
            row++;
        }
        addDrawableChild(ButtonWidget.builder(Text.literal("Apariencia"), button ->
                client.setScreen(new AppearanceScreen())).dimensions(left, height - 35, 95, 20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Cerrar"), button -> client.setScreen(null))
                .dimensions(width / 2 + 140, height - 35, 95, 20).build());
    }

    private boolean matches(ClientModule module) {
        boolean categoryMatch = category.equals("All") || category.equals("New")
                || module.category().equalsIgnoreCase(category);
        boolean textMatch = filter.isBlank()
                || module.name().toLowerCase(Locale.ROOT).contains(filter.toLowerCase(Locale.ROOT))
                || module.description().toLowerCase(Locale.ROOT).contains(filter.toLowerCase(Locale.ROOT));
        return categoryMatch && textMatch;
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (search != null && search.isFocused() && keyCode == 257) {
            client.setScreen(new ModMenuScreen(category, search.getText()));
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0xD90A0A0A);
        int left = width / 2 - 235;
        context.fill(left - 8, 25, left + 475, height - 20, 0xF0141414);
        context.fill(left - 8, 25, left + 475, 27, 0xFFE8332B);
        context.drawTextWithShadow(textRenderer, Text.literal("LEXY MODULES"), left + 4, 35, 0xFFFFFFFF);
        context.drawTextWithShadow(textRenderer, Text.literal("Disabled modules are removed from active render/tick lists."),
                left + 4, 51, 0xFF888888);

        int row = 0;
        for (ClientModule module : LexyClient.MODULES.getModules()) {
            if (!matches(module)) continue;
            int y = 109 + row * 34;
            if (y > height - 48) break;
            context.fill(left, y - 5, left + 315, y + 26, 0xFF1C1C1C);
            context.fill(left, y - 5, left + 2, y + 26, module.enabled() ? 0xFFE8332B : 0xFF444444);
            context.drawText(textRenderer, Text.literal(module.name()), left + 10, y - 1, 0xFFF2F2F2, false);
            context.drawText(textRenderer, Text.literal(module.description()), left + 10, y + 11, 0xFF888888, false);
            row++;
        }
        super.render(context, mouseX, mouseY, delta);
    }
}
