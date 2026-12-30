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

    private String cachedText = "";

    protected abstract String getText(MinecraftClient client);

    @Override
    public final boolean hasTick() {
        return true;
    }

    @Override
    public final void tick(MinecraftClient client) {
        // Dynamic strings are refreshed at 20 TPS, not rebuilt in every render frame.
        if (client.player == null || client.world == null || client.options.hudHidden) {
            cachedText = "";
            return;
        }
        cachedText = getText(client);
    }

    @Override
    public final void render(MinecraftClient client, DrawContext context) {
        if (!"CUSTOM".equalsIgnoreCase(LexyClient.CONFIG.hudStyle)) return;
        if (!"CUSTOM".equalsIgnoreCase(options.hudStyle)) return;
        if (client.player == null || client.world == null || client.options.hudHidden) return;
        String value = cachedText;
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
