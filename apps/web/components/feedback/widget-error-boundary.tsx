"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface WidgetErrorBoundaryProps {
  title?: string;
  children: ReactNode;
}

interface WidgetErrorBoundaryState {
  hasError: boolean;
}

/**
 * Isolates failures in individual dashboard cards/widgets so unrelated
 * workspace panels remain usable.
 */
export class WidgetErrorBoundary extends Component<
  WidgetErrorBoundaryProps,
  WidgetErrorBoundaryState
> {
  state: WidgetErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): WidgetErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[Widget Error Isolated]:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-border bg-surface p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-foreground">
            {this.props.title || "Section temporarily unavailable"}
          </p>
          <p className="text-xs text-muted-foreground">
            Other dashboard sections remain available.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => this.setState({ hasError: false })}
          >
            Retry Section
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
