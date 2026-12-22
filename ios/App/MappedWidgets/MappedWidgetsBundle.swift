import SwiftUI
import WidgetKit

/// Mapped's Home Screen and Lock Screen widgets.
///
/// They read the snapshot the app saves each time it opens (WidgetData.swift)
/// and never sign in or reach the network themselves.
@main
struct MappedWidgetsBundle: WidgetBundle {
    var body: some Widget {
        HomeScreenWidgets().body
        LockScreenWidgets().body
    }
}

struct HomeScreenWidgets: WidgetBundle {
    var body: some Widget {
        YourDayWidget()
        MoonLeadsWidget()
        TodaysMoonWidget()
        MoonWeekWidget()
    }
}

struct LockScreenWidgets: WidgetBundle {
    var body: some Widget {
        MoonRingWidget()
        MoonSignWidget()
        DayScoreWidget()
        NextShiftWidget()
        MoonCountdownWidget()
        TarotWidget()
        StreakWidget()
        GoodForWidget()
    }
}
