// Read-only: returns today's events from the calendars ticked in your Google Calendar.
function doGet() {
  var events = [];
  CalendarApp.getAllCalendars().filter(function (c) { return c.isSelected(); }).forEach(function (c) {
    c.getEventsForDay(new Date()).forEach(function (e) {
      events.push({ title: e.getTitle(), start: e.getStartTime().getTime(), end: e.getEndTime().getTime(), allDay: e.isAllDayEvent() });
    });
  });
  events.sort(function (a, b) { return a.start - b.start; });
  return ContentService.createTextOutput(JSON.stringify(events)).setMimeType(ContentService.MimeType.JSON);
}
