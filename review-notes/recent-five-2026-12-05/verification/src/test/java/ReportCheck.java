import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Random;
import java.util.function.Function;

final class ReportCheck {
    record Totals(long orders, BigDecimal netAmount) {}

    record Difference(LocalDate day, Totals expected, Totals actual) {}

    static List<Difference> inspect(
            Iterator<LocalDate> expectedDays,
            List<LocalDate> boundaryDays,
            long seed,
            Function<LocalDate, Totals> recompute,
            Function<LocalDate, Totals> readReport
    ) {
        var days = new LinkedHashSet<>(boundaryDays);
        days.addAll(sample(expectedDays, seed));

        var differences = new ArrayList<Difference>();
        for (var day : days) {
            var expected = recompute.apply(day);
            var actual = readReport.apply(day);
            if (actual == null
                    || actual.orders() != expected.orders()
                    || actual.netAmount().compareTo(expected.netAmount()) != 0) {
                differences.add(new Difference(day, expected, actual));
            }
        }
        return List.copyOf(differences);
    }

    private static List<LocalDate> sample(Iterator<LocalDate> days, long seed) {
        int limit = 20;
        var sample = new ArrayList<LocalDate>(limit);
        var random = new Random(seed);
        long seen = 0;
        while (days.hasNext()) {
            var day = days.next();
            seen++;
            if (sample.size() < limit) {
                sample.add(day);
                continue;
            }
            long index = random.nextLong(seen);
            if (index < limit) {
                sample.set((int) index, day);
            }
        }
        return sample;
    }
}
