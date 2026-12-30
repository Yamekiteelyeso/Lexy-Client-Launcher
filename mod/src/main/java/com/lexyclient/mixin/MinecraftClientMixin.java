package com.lexyclient.mixin;

import com.lexyclient.LexyClient;
import com.lexyclient.screen.LexyPauseScreen;
import com.lexyclient.screen.LexyTitleScreen;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.GameMenuScreen;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.TitleScreen;
import org.jetbrains.annotations.Nullable;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(MinecraftClient.class)
public abstract class MinecraftClientMixin {
    @Inject(method = "setScreen", at = @At("HEAD"), cancellable = true)
    private void lexy$replaceVanillaScreens(@Nullable Screen screen, CallbackInfo ci) {
        if (screen == null || LexyClient.CONFIG == null) return;
        MinecraftClient client = (MinecraftClient) (Object) this;

        if (screen instanceof TitleScreen && "CUSTOM".equalsIgnoreCase(LexyClient.CONFIG.titleStyle)) {
            ci.cancel();
            client.setScreen(new LexyTitleScreen());
            return;
        }
        if (screen instanceof GameMenuScreen && "CUSTOM".equalsIgnoreCase(LexyClient.CONFIG.pauseStyle)) {
            ci.cancel();
            client.setScreen(new LexyPauseScreen());
        }
    }
}
