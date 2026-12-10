import React, { useEffect, useId, useState, useRef, useMemo } from "react";
import {
  Image,
  View,
  Pressable,
  AccessibilityInfo,
  Animated,
} from "react-native";
import Svg, { Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import type { Shop } from "../data/demo";
import { Txt, Row, useCompact, useTheme } from "./theme";
import { useLocale } from "../lib/i18n";
export function StoreBanner({ shop }: { shop: Shop }) {
  const { c } = useTheme();
  const { t, lang } = useLocale();
  const compact = useCompact();
  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => setLogoFailed(false), [shop.logo]);
  const images = useMemo(
    () =>
      shop.banners?.length ? shop.banners : shop.cover ? [shop.cover] : [],
    [shop.banners, shop.cover],
  );
  const [index, setIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [reduced, setReduced] = useState(false);
  const lastIndex = useRef(0);
  const opacity = useRef(new Animated.Value(1)).current;
  const gradientId = useId().replace(/[^a-z0-9]/gi, "");
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const listener = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduced,
    );
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (images.length < 2 || reduced) return;
    const timer = setTimeout(
      () => setIndex((i) => (i + 1) % images.length),
      6000,
    );
    return () => clearTimeout(timer);
  }, [images.length, index, reduced]);
  useEffect(() => {
    if (lastIndex.current === index) return;
    setPreviousIndex(lastIndex.current);
    lastIndex.current = index;
    opacity.setValue(0);
    const animation = Animated.timing(opacity, {
      toValue: 1,
      duration: reduced ? 0 : 550,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (finished) setPreviousIndex(null);
    });
    return () => animation.stop();
  }, [index, reduced, opacity]);
  useEffect(() => {
    images.forEach((uri) => {
      void Image.prefetch(uri).catch(() => {});
    });
  }, [images]);
  const hours = Object.entries(shop.hours ?? {}).filter(([, value]) =>
    value.trim(),
  );
  return (
    <View
      style={{
        borderRadius: 16,
        overflow: "hidden",
        backgroundColor: c.surface,
        minHeight: compact ? 340 : 380,
        justifyContent: "flex-end",
      }}
    >
      {images.length > 0 && (
        <>
          {previousIndex !== null && (
            <Image
              source={{ uri: images[previousIndex % images.length] }}
              resizeMode="cover"
              accessible={false}
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: 0,
                right: 0,
                width: "100%",
                height: "100%",
              }}
            />
          )}
          <Animated.Image
            source={{ uri: images[index % images.length] }}
            accessibilityLabel={`${shop.name} — banner ${index + 1}`}
            resizeMode="cover"
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              right: 0,
              width: "100%",
              height: "100%",
              opacity,
            }}
          />
          <Svg
            pointerEvents="none"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            style={{ position: "absolute", top: 0, left: 0 }}
          >
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={c.surface} stopOpacity="0" />
                <Stop offset="0.20" stopColor={c.surface} stopOpacity="0" />
                <Stop offset="0.62" stopColor={c.surface} stopOpacity="0.98" />
                <Stop offset="1" stopColor={c.surface} stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
          </Svg>
        </>
      )}
      {images.length > 1 && (
        <Row
          style={{
            position: "absolute",
            top: 12,
            right: 12,
            zIndex: 2,
            gap: 0,
          }}
        >
          {images.map((uri, i) => (
            <Pressable
              key={uri + i}
              accessibilityRole="button"
              accessibilityLabel={`Exibir banner ${i + 1}`}
              accessibilityState={{ selected: index === i }}
              onPress={() => setIndex(i)}
              style={{
                width: 26,
                height: 26,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  borderWidth: 1,
                  borderColor: c.surface,
                  backgroundColor: index === i ? c.primary : c.muted,
                  opacity: index === i ? 1 : 0.45,
                }}
              />
            </Pressable>
          ))}
        </Row>
      )}
      <View
        style={{
          padding: compact ? 20 : 28,
          gap: 8,
          paddingTop: images.length ? 155 : 24,
        }}
      >
        <Row style={{ flexWrap: "nowrap", gap: 12, alignItems: "center" }}>
          {!!shop.logo && !logoFailed && (
            <Image
              source={{ uri: shop.logo }}
              accessibilityLabel={`Logo de ${shop.name}`}
              resizeMode="contain"
              onError={() => setLogoFailed(true)}
              style={{
                width: compact ? 44 : 52,
                height: compact ? 44 : 52,
                borderRadius: 10,
                backgroundColor: c.surface,
                borderWidth: 1,
                borderColor: c.border,
              }}
            />
          )}
          <Txt
            size={compact ? 29 : 38}
            bold
            style={{ letterSpacing: -0.7, flexShrink: 1 }}
          >
            {shop.name}
          </Txt>
        </Row>
        {hours.length > 0 && (
          <View style={{ gap: 3 }}>
            <Txt size={12} bold>
              {t.hours}
            </Txt>
            <Row style={{ gap: 8 }}>
              {hours.map(([day, time]) => (
                <Txt key={day} muted size={12}>
                  {day}: {time}
                </Txt>
              ))}
            </Row>
          </View>
        )}
        {!!shop.description && (
          <Txt muted size={13} style={{ maxWidth: 650 }}>
            {shop.description}
          </Txt>
        )}
        {!!shop.address && (
          <Txt muted size={11}>
            {shop.address}
          </Txt>
        )}
      </View>
    </View>
  );
}
