"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";

export interface CustomSelectProps {
    label: string;
    value: string;
    options: string[];
    onChange: (value: string) => void;
    placeholder?: string;
    disabled?: boolean;
    frontBgBlack?: boolean;
    searchable?: boolean;
    mobileDarkDropdown?: boolean;
}

interface DropdownPosition {
    top: number;
    left: number;
    width: number;
    maxHeight: number;
}

export function CustomSelect(props: CustomSelectProps) {
    const {
        label,
        value,
        options,
        onChange,
        placeholder = "Select an option",
        disabled = false,
        frontBgBlack = false,
        searchable = false,
        mobileDarkDropdown = false,
    } = props;
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [mounted, setMounted] = useState(false);
    const [position, setPosition] = useState<DropdownPosition | null>(null);

    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!open || !mobileDarkDropdown || window.innerWidth > 639) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [open, mobileDarkDropdown]);

    const updatePosition = useCallback(() => {
        if (!triggerRef.current) return;

        const rect = triggerRef.current.getBoundingClientRect();
        const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
        const viewportWidth = window.innerWidth;

        const gap = 8;
        const margin = 12;
        const desiredHeight = 340;

        const spaceBelow = Math.max(0, viewportHeight - rect.bottom - gap - margin);
        const spaceAbove = Math.max(0, rect.top - gap - margin);

        const showAbove = spaceBelow < Math.min(desiredHeight, 220) && spaceAbove > spaceBelow;
        const availableHeight = showAbove ? spaceAbove : spaceBelow;
        const maxHeight = Math.max(80, Math.min(desiredHeight, availableHeight));
        // Searchable dropdowns need room for a readable input on narrow phones.
        const minWidth = searchable && viewportWidth <= 480 ? 240 : rect.width;
        const width = Math.min(Math.max(rect.width, minWidth), viewportWidth - margin * 2);

        const left = Math.max(margin, Math.min(rect.left, viewportWidth - width - margin));

        const top = showAbove ? Math.max(margin, rect.top - gap - maxHeight) : rect.bottom + gap;

        setPosition({ top, left, width, maxHeight });

        // The menu usually renders shorter than its max height. Align using its
        // rendered height so an above-trigger menu stays snug against the field.
        requestAnimationFrame(() => {
            const menuHeight = dropdownRef.current?.getBoundingClientRect().height;
            if (!menuHeight) return;
            const nextTop = showAbove
                ? Math.max(margin, rect.top - gap - menuHeight)
                : rect.bottom + gap;
            setPosition((current) =>
                current && current.top !== nextTop ? { ...current, top: nextTop } : current,
            );
        });
    }, [searchable]);

    useEffect(() => {
        if (!open) return;

        updatePosition();

        const handleScroll = () => updatePosition();
        const handleResize = () => updatePosition();
        const visualViewport = window.visualViewport;

        window.addEventListener("scroll", handleScroll, true);
        window.addEventListener("resize", handleResize);
        visualViewport?.addEventListener("resize", handleResize);
        visualViewport?.addEventListener("scroll", handleScroll);

        if (searchable) {
            requestAnimationFrame(() => searchRef.current?.focus());
        }

        return () => {
            window.removeEventListener("scroll", handleScroll, true);
            window.removeEventListener("resize", handleResize);
            visualViewport?.removeEventListener("resize", handleResize);
            visualViewport?.removeEventListener("scroll", handleScroll);
        };
    }, [open, searchable, updatePosition]);

    useEffect(() => {
        if (!open) return;

        const handleOutsideClick = (event: MouseEvent) => {
            const target = event.target as Node;

            if (!containerRef.current?.contains(target) && !dropdownRef.current?.contains(target)) {
                setOpen(false);
                setSearch("");
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setOpen(false);
                setSearch("");
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [open]);

    const filteredOptions = searchable
        ? options.filter((option) => option.toLowerCase().includes(search.trim().toLowerCase()))
        : options;

    const selectOption = (option: string) => {
        onChange(option);
        setOpen(false);
        setSearch("");
    };

    const dropdown = (
        <div
            ref={dropdownRef}
            style={{
                position: "fixed",
                top: position?.top ?? 0,
                left: position?.left ?? 0,
                width: position?.width ?? 0,
                maxHeight: position?.maxHeight ?? 340,
                zIndex: 99999,
            }}
            className={`border-border bg-surface overflow-hidden rounded-xl border shadow-xl transition-[opacity,transform] duration-150 ${
                mobileDarkDropdown ? "mobile-dark-search-dropdown" : ""
            } ${
                open && position
                    ? "visible translate-y-0 scale-100 opacity-100"
                    : "pointer-events-none invisible -translate-y-1 scale-[0.98] opacity-0"
            }`}
        >
            {searchable && <div className={`border-border border-b p-2.5 ${mobileDarkDropdown ? "mobile-dark-search-header" : ""}`}>
                {mobileDarkDropdown && <div className="mobile-dark-search-title-row">
                    <span className="text-muted text-xs font-semibold">Search {label.toLowerCase()}</span>
                    <button
                        type="button"
                        onClick={() => {
                            setOpen(false);
                            setSearch("");
                        }}
                        className="mobile-dark-search-close-button"
                        aria-label={`Close ${label.toLowerCase()} search`}
                    >
                        <X size={19} />
                    </button>
                </div>}
                <div className={`custom-select-search border-border bg-background flex h-10 items-center gap-2.5 rounded-lg border px-3 transition-colors ${mobileDarkDropdown ? "mobile-dark-search-input" : ""}`}>
                    <Search size={15} className="text-muted shrink-0" />

                    <input
                        ref={searchRef}
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={`Search ${label.toLowerCase()}...`}
                        className="custom-select-search-field text-foreground placeholder:text-muted h-full min-w-0 flex-1 bg-transparent text-[13px] outline-none focus:outline-none focus-visible:outline-none focus:ring-0"
                    />

                    {search && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearch("");
                                searchRef.current?.focus();
                            }}
                            className={`text-muted hover:text-primary shrink-0 transition-colors ${mobileDarkDropdown ? "mobile-dark-search-clear" : ""}`}
                            aria-label="Clear search"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>}

            {/* Options */}
            <div
                role="listbox"
                aria-label={label}
                className="overflow-y-auto p-1.5"
                style={{
                    maxHeight: Math.max(40, (position?.maxHeight ?? 340) - (searchable ? 112 : 52)),
                }}
            >
                {filteredOptions.length > 0 ? (
                    filteredOptions.map((option) => {
                        const selected = value === option;

                        return (
                            <button
                                key={option}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => selectOption(option)}
                                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left text-[13px] font-medium transition-colors ${
                                    selected
                                        ? "bg-primary/15 text-primary"
                                        : "text-foreground/80 hover:bg-surface-light hover:text-primary"
                                }`}
                            >
                                <span className="truncate">{option}</span>

                                {selected && <Check size={16} className="text-primary shrink-0" />}
                            </button>
                        );
                    })
                ) : (
                    <p className="text-muted px-3 py-7 text-center text-xs">
                        No matching options found
                    </p>
                )}
            </div>

            {/* Footer */}
            <div className="border-border border-t px-3 py-2.5">
                <p className="text-muted text-[10px] font-medium">
                    {filteredOptions.length} {filteredOptions.length === 1 ? "option" : "options"}{" "}
                    available
                </p>
            </div>
        </div>
    );

    return (
        <div ref={containerRef} className="relative w-full min-w-0">
            <label className="text-muted mb-2 block px-1 text-[10px] font-bold tracking-[0.15em] uppercase">
                {label}
            </label>

            {/* Trigger */}
            <button
                ref={triggerRef}
                type="button"
                disabled={disabled}
                onClick={() => {
                    if (!open) {
                        setSearch("");
                        setPosition(null);
                        setOpen(true);
                    } else {
                        setOpen(false);
                        setSearch("");
                    }
                }}
                aria-haspopup="listbox"
                aria-expanded={open}
                className={`flex h-[46px] w-full items-center justify-between gap-3 rounded-lg border px-3.5 text-left text-[14px] font-semibold transition-all duration-200 outline-none ${
                    frontBgBlack
                        ? "border-border bg-background text-foreground"
                        : "border-border/30 bg-white text-black"
                } ${open ? "border-primary ring-primary/15 ring-2" : "hover:border-primary/60"} ${
                    disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                }`}
            >
                <span
                    className={`min-w-0 truncate ${
                        value
                            ? frontBgBlack
                                ? "text-foreground"
                                : "text-black"
                            : frontBgBlack
                              ? "text-gray-300"
                              : "text-black/40"
                    }`}
                >
                    {value || placeholder}
                </span>

                <ChevronDown
                    size={17}
                    className={`shrink-0 transition-transform duration-200 ${
                        frontBgBlack ? "text-muted" : "text-black/50"
                    } ${open ? "text-primary rotate-180" : ""}`}
                />
            </button>

            {/* Portal dropdown */}
            {mounted && createPortal(dropdown, document.body)}
        </div>
    );
}
