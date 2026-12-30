package com.lexyclient.screen;

import com.lexyclient.LexyClient;
import com.lexyclient.module.ClientModule;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.client.gui.widget.TextFieldWidget;
import net.minecraft.text.Text;

public final class ModuleConfigScreen extends Screen {
    private final String moduleId;
    private TextFieldWidget xField;
    private TextFieldWidget yField;
    private TextFieldWidget scaleField;
    private TextFieldWidget colorField;

    public ModuleConfigScreen(String moduleId) {
        super(Text.literal("Module settings"));
        this.moduleId = moduleId;
    }

    @Override
    protected void init() {
        ClientModule module = LexyClient.MODULES.get(moduleId);
        if (module == null) {
            client.setScreen(new ModMenuScreen());
            return;
        }
        var options = module.options();
        int x = width / 2 - 120;
        int y = height / 2 - 70;
        xField = field(x, y, "X", Integer.toString(options.x));
        yField = field(x, y + 34, "Y", Integer.toString(options.y));
        scaleField = field(x, y + 68, "Scale", Float.toString(options.scale));
        colorField = field(x, y + 102, "Color HEX", String.format("%08X", options.color));
        addDrawableChild(xField);
        addDrawableChild(yField);
        addDrawableChild(scaleField);
        addDrawableChild(colorField);
        addDrawableChild(ButtonWidget.builder(Text.literal(
                "Estilo: " + ("CUSTOM".equalsIgnoreCase(options.hudStyle) ? "Lexy Client" : "Vanilla")), button -> {
            options.hudStyle = "CUSTOM".equalsIgnoreCase(options.hudStyle) ? "VANILLA" : "CUSTOM";
            LexyClient.saveConfig();
            client.setScreen(new ModuleConfigScreen(moduleId));
        }).dimensions(x, y + 132, 238, 22).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Guardar"), button -> save())
                .dimensions(x, y + 160, 115, 22).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Volver"), button ->
                client.setScreen(new ModMenuScreen(module.category()))).dimensions(x + 123, y + 160, 115, 22).build());
    }

    private TextFieldWidget field(int x, int y, String hint, String value) {
        TextFieldWidget field = new TextFieldWidget(textRenderer, x, y, 238, 20, Text.literal(hint));
        field.setPlaceholder(Text.literal(hint));
        field.setText(value);
        return field;
    }

    private void save() {
        ClientModule module = LexyClient.MODULES.get(moduleId);
        if (module == null) return;
        try {
            var options = module.options();
            options.x = Integer.parseInt(xField.getText().trim());
            options.y = Integer.parseInt(yField.getText().trim());
            options.scale = Math.max(0.5f, Math.min(3.0f, Float.parseFloat(scaleField.getText().trim())));
            options.color = (int) Long.parseLong(colorField.getText().trim().replace("#", ""), 16);
            LexyClient.saveConfig();
            client.setScreen(new ModMenuScreen(module.category()));
        } catch (NumberFormatException exception) {
            if (client.player != null) client.player.sendMessage(
                    Text.literal("Revisa los valores numéricos y el color hexadecimal."), false);
        }
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0xFF0A0A0A);
        ClientModule module = LexyClient.MODULES.get(moduleId);
        context.drawCenteredTextWithShadow(textRenderer,
                Text.literal(module == null ? "Module settings" : module.name().toUpperCase()), width / 2, height / 2 - 105, 0xFFFFFFFF);
        context.drawCenteredTextWithShadow(textRenderer, Text.literal("Posición, escala y color del HUD"), width / 2, height / 2 - 90, 0xFF888888);
        context.drawTextWithShadow(textRenderer, Text.literal("X"), width / 2 - 140, height / 2 - 63, 0xFFAAAAAA);
        context.drawTextWithShadow(textRenderer, Text.literal("Y"), width / 2 - 140, height / 2 - 29, 0xFFAAAAAA);
        context.drawTextWithShadow(textRenderer, Text.literal("Scale"), width / 2 - 140, height / 2 + 5, 0xFFAAAAAA);
        context.drawTextWithShadow(textRenderer, Text.literal("Color"), width / 2 - 140, height / 2 + 39, 0xFFAAAAAA);
        super.render(context, mouseX, mouseY, delta);
    }
}
