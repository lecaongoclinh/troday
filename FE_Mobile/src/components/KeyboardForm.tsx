import React, { useEffect, useImperativeHandle, useRef } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput } from "react-native";

// A native Modal has its own window, outside the app's keyboard-aware layout.
export function KeyboardSheet({ children }: React.PropsWithChildren) {
    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "web" ? undefined : "padding"}
            style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "#15382E66" }}
        >
            {children}
        </KeyboardAvoidingView>
    );
}

export function FormScrollView({ ref, onFocus, onLayout, onScroll, ...props }: React.ComponentPropsWithRef<typeof ScrollView>) {
    const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
    const offset = useRef(0);
    const viewport = useRef(0);
    const frame = useRef<number | undefined>(undefined);
    useImperativeHandle(ref, () => scroll.current!, []);
    useEffect(() => () => {
        if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    }, []);

    function revealInput() {
        if (Platform.OS === "web") return;
        if (frame.current !== undefined) cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            const field = TextInput.State.currentlyFocusedInput();
            const content = scroll.current?.getInnerViewRef();
            if (!field || !content || !viewport.current) return;
            // Measure inside this form only. An input in a nested modal belongs to another scroll view.
            field.measureLayout(content, (_, top, _width, height) => {
                if (field !== TextInput.State.currentlyFocusedInput()) return;
                const bottom = top + height + 16;
                const y = offset.current;
                if (bottom > y + viewport.current) {
                    scroll.current?.scrollTo({ y: bottom - viewport.current, animated: true });
                } else if (top < y + 12) {
                    scroll.current?.scrollTo({ y: Math.max(0, top - 12), animated: true });
                }
            }, () => {});
        });
    }

    return (
        <ScrollView
            ref={scroll}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            {...props}
            onFocus={event => {
                onFocus?.(event);
                revealInput();
            }}
            onLayout={event => {
                viewport.current = event.nativeEvent.layout.height;
                onLayout?.(event);
                revealInput();
            }}
            onScroll={event => {
                offset.current = event.nativeEvent.contentOffset.y;
                onScroll?.(event);
            }}
        />
    );
}
