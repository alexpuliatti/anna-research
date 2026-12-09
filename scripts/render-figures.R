# Run from the repository root with Rscript scripts/render-figures.R
library(ggplot2)
library(ragg)

trends <- read.csv("data/trends.csv")
outcomes <- read.csv("data/outcomes.csv")
coverage <- read.csv("data/treatment-coverage.csv")
dir.create("figures", showWarnings = FALSE)

ink <- "#172F3A"
teal <- "#006C75"
copper <- "#AA4C25"
muted <- "#495F67"
grid <- "#DDE4E2"
base <- theme_minimal(base_size = 13, base_family = "sans") +
  theme(text = element_text(colour = ink), panel.grid.minor = element_blank(),
        axis.text = element_text(colour = muted), axis.title = element_text(colour = muted),
        plot.title = element_text(size = 22, face = "bold", lineheight = 1.06),
        plot.subtitle = element_text(size = 13, margin = margin(b = 13)),
        plot.caption = element_text(size = 10, colour = muted, hjust = 0, margin = margin(t = 14)),
        plot.title.position = "plot", plot.caption.position = "plot",
        plot.background = element_rect(fill = "white", colour = NA),
        strip.text = element_text(size = 14, face = "bold", hjust = 0),
        plot.margin = margin(17, 23, 17, 18))
save_plot <- function(plot, filename, width, height) {
  ggsave(file.path("figures", filename), plot, device = ragg::agg_png,
         width = width, height = height, units = "in", dpi = 145, bg = "white")
}
pct <- function(x) paste0(x, "%")

us <- subset(trends, grepl("^nsduh_.*_mde_(12-17|18-25|26-49|50plus)$", series_id))
us$period <- ifelse(us$year_end < 2020, "Earlier design", "Redesigned survey")
us$age <- factor(us$age_group, levels = c("12-17", "18-25", "26-49", "50+"),
                 labels = c("Ages 12–17", "Ages 18–25", "Ages 26–49", "Ages 50+"))
stopifnot(!anyNA(us$age), all(us$se_pp > 0))
us$low <- us$estimate_pct - 1.96 * us$se_pp
us$high <- us$estimate_pct + 1.96 * us$se_pp
us$age_class <- ifelse(us$age_group %in% c("12-17", "18-25"), "Younger", "Older")
end_us <- subset(us, (age_class == "Younger" & (year_end == 2004 |
  (age_group == "18-25" & year_end == 2005) | year_end %in% c(2019, 2021, 2025))) |
  (age_class == "Older" & year_end == 2025))
end_us$label_y <- end_us$estimate_pct + ifelse(end_us$year_end == 2019, -2, 1.9)
chart <- ggplot(us, aes(year_end, estimate_pct, group = period)) +
  annotate("rect", xmin = 2019.65, xmax = 2020.35, ymin = -Inf, ymax = Inf, fill = "#EFECE5") +
  geom_ribbon(aes(ymin = low, ymax = high, fill = age_class), alpha = .17, colour = NA) +
  geom_line(aes(colour = age_class), linewidth = .95) +
  geom_point(aes(colour = age_class), size = 1.5) +
  geom_text(data = end_us, aes(y = label_y, label = sprintf("%.1f%%", estimate_pct)),
            size = 3.6, fontface = "bold", colour = ink) +
  facet_wrap(~age, ncol = 2) +
  scale_colour_manual(values = c(Younger = teal, Older = muted)) +
  scale_fill_manual(values = c(Younger = teal, Older = muted)) +
  scale_y_continuous(breaks = c(0, 5, 10, 15, 20), limits = c(0, 24), labels = pct) +
  scale_x_continuous(breaks = c(2005, 2010, 2015, 2020, 2025),
                     limits = c(2003.4, 2026.3)) +
  labs(title = "US youth depression rose before 2020 and fell in the newer survey",
       subtitle = "Share of each age group reporting a major depressive episode in the past 12 months",
       x = NULL, y = NULL,
       caption = "SAMHSA, NSDUH. Shading around each line shows approximate 95% intervals (±1.96 standard errors).\nThe gap marks a survey redesign. Changes across the gap cannot be estimated from these lines.") +
  base + theme(legend.position = "none", panel.grid.major.x = element_blank(),
               panel.spacing = grid::unit(1, "lines"))
save_plot(chart, "01-us-trends.png", 11.0, 6.8)

eng <- subset(trends, series_id %in% c("apms_16_24_cmhc", "apms_16_24_dep"))
eng$measure <- ifelse(eng$series_id == "apms_16_24_cmhc", "Any common condition", "Depressive episode")
last_eng <- subset(eng, year_end == 2024)
chart <- ggplot(eng, aes(year_end, estimate_pct, group = measure, colour = measure, shape = measure)) +
  geom_line(linewidth = .9) +
  geom_errorbar(aes(ymin = ci95_low_pct, ymax = ci95_high_pct), width = .55) +
  geom_point(size = 3.1) +
  geom_text(data = last_eng, aes(label = paste0(measure, "\n", sprintf("%.1f%%", estimate_pct))),
            hjust = 0, nudge_x = 1.15, size = 4.2, fontface = "bold", lineheight = .95) +
  scale_colour_manual(values = c("Any common condition" = teal, "Depressive episode" = copper)) +
  scale_shape_manual(values = c("Any common condition" = 16, "Depressive episode" = 17)) +
  scale_x_continuous(breaks = c(1993, 2000, 2007, 2014, 2024),
                     labels = c("1993", "2000", "2007", "2014", "2023/24"), limits = c(1992, 2035)) +
  scale_y_continuous(limits = c(0, 35), breaks = seq(0, 30, 10), labels = pct) +
  labs(title = "In England the broader measure rose more clearly",
       subtitle = "Share of 16–24-year-olds meeting past-week interview criteria",
       x = NULL, y = NULL, caption = "Adult Psychiatric Morbidity Survey, technical annex Table 1.A.5. Bars show published 95% confidence intervals.\nDepressive episodes fall within the broader category. The two series overlap.") +
  base + theme(legend.position = "none", panel.grid.major.x = element_blank())
save_plot(chart, "02-england-measures.png", 10, 4.8)

schiz <- subset(outcomes, study == "Healy 2025" & outcome == "Schizophrenia (ICD-10 F20)" & measure == "crude percent")
stopifnot(nrow(schiz) == 2)
dots <- do.call(rbind, lapply(seq_len(nrow(schiz)), function(i) {
  row <- schiz[i, ]
  n_per_thousand <- round(1000 * row$events / row$group_n)
  caption <- if (grepl("^No ", row$group_or_comparison)) "No such record" else "Depression recorded before 18"
  data.frame(col = (0:999) %% 50, row = -(0:999 %/% 50), case = 1:1000 <= n_per_thousand,
             panel = paste0(caption, "\n", n_per_thousand, " in 1,000"))
}))
dots$panel <- factor(dots$panel, levels = unique(dots$panel))
chart <- ggplot(dots, aes(col, row)) +
  geom_point(data = subset(dots, !case), size = 1.38, colour = "#CAD6D6") +
  geom_point(data = subset(dots, case), size = 1.9, shape = 15, colour = copper) +
  facet_wrap(~panel, nrow = 1) + coord_equal() +
  labs(title = "Later schizophrenia was uncommon in both Finnish groups",
       subtitle = "Dark squares show diagnoses per 1,000 people. Participants were aged 20–29 when follow-up ended.",
       caption = "Healy et al., Finnish birth registers, 1987–97 births. Rounded from 457/22,666 and 1,895/655,880.\nThe exposure was depression recorded in public child or adolescent psychiatric care. Follow-up length varied.") +
  base + theme(axis.text = element_blank(), axis.title = element_blank(), panel.grid = element_blank(),
               strip.text = element_text(size = 15, face = "bold", hjust = 0, margin = margin(b = 8)))
save_plot(chart, "03-schizophrenia.png", 10.3, 4.25)

coverage$region <- factor(coverage$region, levels = rev(coverage$region))
chart <- ggplot(coverage, aes(estimate_pct, region)) +
  geom_segment(aes(x = low95_ui_pct, xend = high95_ui_pct, yend = region),
               linewidth = 1.15, colour = muted) +
  geom_point(size = 4, colour = teal) +
  geom_text(aes(x = high95_ui_pct + .9, label = sprintf("%.1f%%", estimate_pct)),
            hjust = 0, size = 4.5, fontface = "bold") +
  scale_x_continuous(breaks = seq(0, 40, 10), limits = c(0, 40), labels = pct) +
  labs(title = "Few people with major depression received an adequate course of care",
       subtitle = "Modelled share of people with major depressive disorder receiving minimally adequate treatment, all ages, 2021",
       x = NULL, y = NULL,
       caption = "Santomauro et al. (2024). Lines show 95% uncertainty intervals. The model draws on studies from 31 countries.\nCoverage measures a minimum number of visits or medication and follow-up. Recovery was not measured.") +
  base + theme(panel.grid.major.y = element_blank(), axis.text.y = element_text(size = 13, colour = ink))
save_plot(chart, "04-treatment-coverage.png", 11, 4)
