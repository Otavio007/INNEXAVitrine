import React from "react";
import { View, Pressable } from "react-native";
import type { Product } from "../domain/commerce";
import { Txt, Row, Card, Badge, useCompact, useTheme } from "./theme";
import { ProductPhoto } from "./ProductPhoto";
import { useLocale } from "../lib/i18n";
import { readableOn } from "../domain/appearance";
export function StoreProducts({
  products,
  food,
  cartEnabled = true,
  formatPrice,
  onOpen,
}: {
  products: Product[];
  food: boolean;
  cartEnabled?: boolean;
  formatPrice: (value: number) => string;
  onOpen: (product: Product) => void;
}) {
  const { t } = useLocale();
  const { c } = useTheme();
  const compact = useCompact();
  const addIcon = (
    <View
      style={{
        width: 28,
        height: 28,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: c.primary,
      }}
    >
      <Txt size={18} style={{ color: readableOn(c.primary) }}>
        {cartEnabled ? "＋" : "›"}
      </Txt>
    </View>
  );
  const price = (p: Product) => (
    <Row style={{ gap: 6 }}>
      <Txt size={food ? 16 : compact ? 14 : 17} bold>
        {p.inquiry ? t.inquiry : formatPrice(p.salePrice ?? p.price)}
      </Txt>
      {p.salePrice != null && !p.inquiry && (
        <Txt muted size={11} style={{ textDecorationLine: "line-through" }}>
          {formatPrice(p.price)}
        </Txt>
      )}
    </Row>
  );
  if (food) {
    const categories = [
      ...new Set(products.map((product) => product.category)),
    ];
    return (
      <View
        testID="food-menu"
        style={{ width: "100%", maxWidth: 880, alignSelf: "center", gap: 28 }}
      >
        {categories.map((category) => (
          <View key={category} style={{ gap: 10 }}>
            <Row style={{ gap: 12, alignItems: "center" }}>
              <Txt size={20} bold>
                {category || t.menu}
              </Txt>
              <View style={{ height: 1, backgroundColor: c.border, flex: 1 }} />
              <Txt muted size={11}>
                {products.filter((p) => p.category === category).length}
              </Txt>
            </Row>
            {products
              .filter((p) => p.category === category)
              .map((p) => (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${t.details}: ${p.name}`}
                  onPress={() => onOpen(p)}
                  style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
                >
                  <Card style={{ padding: compact ? 14 : 18, gap: 0 }}>
                    <Row
                      style={{
                        flexWrap: "nowrap",
                        alignItems: "center",
                        gap: compact ? 14 : 22,
                      }}
                    >
                      <View style={{ flex: 1, minWidth: 0, gap: 7 }}>
                        <Row style={{ gap: 6 }}>
                          <Txt
                            size={compact ? 16 : 18}
                            bold
                            style={{ flexShrink: 1 }}
                          >
                            {p.name}
                          </Txt>
                          {p.featured && (
                            <Txt size={11} style={{ color: c.primary }}>
                              ★
                            </Txt>
                          )}
                        </Row>
                        <Txt muted size={12} numberOfLines={2}>
                          {p.description}
                        </Txt>
                        <View style={{ marginTop: 4 }}>{price(p)}</View>
                        {!p.available && <Badge>{t.unavailable}</Badge>}
                      </View>
                      <View
                        style={{
                          width: compact ? 86 : 112,
                          height: compact ? 86 : 104,
                        }}
                      >
                        <ProductPhoto
                          uri={p.images[0]}
                          label={p.name}
                          style={{
                            width: "100%",
                            height: "100%",
                            borderRadius: 9,
                            backgroundColor: c.border,
                          }}
                        />
                        <View
                          style={{
                            position: "absolute",
                            bottom: -4,
                            right: -4,
                            borderWidth: 3,
                            borderColor: c.surface,
                            borderRadius: 11,
                          }}
                        >
                          {addIcon}
                        </View>
                      </View>
                    </Row>
                  </Card>
                </Pressable>
              ))}
          </View>
        ))}
      </View>
    );
  }
  return (
    <Row
      style={{
        alignItems: "stretch",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      {products.map((p) => (
        <Pressable
          key={p.id}
          testID="catalogue-product"
          accessibilityRole="button"
          accessibilityLabel={`${t.details}: ${p.name}`}
          onPress={() => onOpen(p)}
          style={({ pressed }) => ({
            width: compact ? "48%" : "31.9%",
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <Card
            style={{ padding: 0, overflow: "hidden", height: "100%", gap: 0 }}
          >
            <View style={{ position: "relative" }}>
              <ProductPhoto
                uri={p.images[0]}
                label={p.name}
                style={{
                  width: "100%",
                  aspectRatio: 1,
                  backgroundColor: c.border,
                }}
              />
              {p.featured && (
                <View
                  style={{
                    position: "absolute",
                    top: 8,
                    right: 8,
                    backgroundColor: c.surface,
                    borderRadius: 14,
                    paddingHorizontal: 7,
                    paddingVertical: 3,
                  }}
                >
                  <Txt size={11} style={{ color: c.primary }}>
                    ★
                  </Txt>
                </View>
              )}
            </View>
            <View style={{ padding: compact ? 11 : 16, gap: 7, flex: 1 }}>
              <Txt muted size={10} numberOfLines={1}>
                {p.category.toLocaleUpperCase()}
              </Txt>
              <Txt size={compact ? 14 : 18} bold numberOfLines={2}>
                {p.name}
              </Txt>
              {!compact && (
                <Txt muted size={12} numberOfLines={2}>
                  {p.description}
                </Txt>
              )}
              <View style={{ marginTop: "auto", paddingTop: 7, gap: 8 }}>
                {price(p)}
                <Row style={{ justifyContent: "space-between" }}>
                  <Txt size={11} muted>
                    {t.details}
                  </Txt>
                  {addIcon}
                </Row>
              </View>
              {!p.available && <Badge>{t.unavailable}</Badge>}
            </View>
          </Card>
        </Pressable>
      ))}
    </Row>
  );
}
