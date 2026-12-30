package com.lexyclient.module;

import com.lexyclient.LexyClient;
import com.lexyclient.config.LexyConfig;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.text.Text;

public abstract class TextHudModule extends ClientModule {
    protected TextHudModule(LexyConfig config, String id, String name, String category,
                            String description, boolean defaultEnabled) {
        super(config, id, name, category, description, defaultEnabled);
    }

    protected abstract String getText(MinecraftClient client);

    @Override
    public final void render(MinecraftClient client, DrawContext context) {
        if (!"CUSTOM".equalsIgnoreCase(LexyClient.CONFIG.hudStyle)) return;
        if (client.player == null || client.world == null || client.options.hudHidden) return;
        String value = getText(client);
        if (value == null || value.isBlank()) return;

        float scale = Math.max(0.5f, Math.min(3.0f, options.scale));
        var matrices = context.getMatrices();
        matrices.push();
        matrices.translate(options.x, options.y, 0.0f);
        matrices.scale(scale, scale, 1.0f);
        int width = client.textRenderer.getWidth(value);
        context.fill(-4, -3, width + 5, 13, 0x99090909);
        context.drawTextWithShadow(client.textRenderer, Text.literal(value), 0, 0, options.color);
        matrices.pop();
    }
}
