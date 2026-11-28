import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jain_community_platform/core/api/api_client.dart';
import 'package:jain_community_platform/features/website/data/website_repository.dart';
import 'package:jain_community_platform/features/website/presentation/website_editor_page.dart';

class RecordingWebsiteRepository extends WebsiteRepository {
  RecordingWebsiteRepository(this.site)
      : super(ApiClient(baseUrl: Uri.parse('https://example.test/')));

  final Map<String, dynamic> site;
  Map<String, dynamic>? published;

  @override
  Future<Map<String, dynamic>> getSite() async =>
      Map<String, dynamic>.from(site);

  @override
  Future<Map<String, dynamic>> updateSite(
    Map<String, dynamic> config,
  ) async {
    published = Map<String, dynamic>.from(config);
    site
      ..clear()
      ..addAll(published!);
    return Map<String, dynamic>.from(config);
  }
}

void main() {
  testWidgets(
    'publishes localized hero and stable event overrides for enabled locales',
    (tester) async {
      final site = <String, dynamic>{
        'tenantId': 'tenant-1',
        'theme': {
          'primary': '#F57C00',
          'secondary': '#8B2E1B',
          'background': '#FFF4DE',
          'surface': '#FFFDF8',
          'accent': '#E65100',
        },
        'header': {
          'languages': ['हिन्दी', 'मराठी', 'English'],
          'navItems': [
            {'label': 'Home', 'target': '/'},
            {'label': 'Events', 'target': '#events'},
          ],
        },
        'hero': {
          'title': 'Base hero title',
          'subtitle': 'Base subtitle',
          'description': 'Base description',
        },
        'about': {'title': 'Base about', 'body': 'Base about body'},
        'templeDirectory': {
          'enabled': true,
          'title': 'Base directory',
          'subtitle': 'Base directory subtitle',
          'limit': 6,
        },
        'events': {
          'enabled': true,
          'title': 'Base events',
          'items': [
            {
              'id': 'event-1',
              'title': 'Base event',
              'badge': 'Upcoming',
              'dateLabel': '25 October',
              'description': 'Base event details',
            },
          ],
        },
        'gallery': {
          'enabled': true,
          'title': 'Base gallery',
          'items': [
            {
              'id': 'gallery-1',
              'title': 'Base gallery image',
              'imageUrl': 'https://cdn.example.test/gallery.jpg',
              'alt': 'Temple entrance',
            },
          ],
        },
        'seva': {
          'enabled': true,
          'title': 'Base seva',
          'items': [
            {
              'id': 'seva-1',
              'label': 'Base seva',
              'subtitle': 'Base seva details',
              'icon': 'local_florist',
            },
          ],
        },
        'localizedContent': {
          'hi': {
            'hero': {'title': 'Existing Hindi title'},
          },
          'en': {
            'hero': {'title': 'Existing English title'},
          },
        },
        'quickInfo': [],
        'contact': {},
        'footer': {'tagline': 'Base footer'},
      };
      final repository = RecordingWebsiteRepository(site);

      await tester.pumpWidget(MaterialApp(
        home: WebsiteEditorPage(
          repository: repository,
          tenantName: 'Example temple',
        ),
      ));
      await tester.pumpAndSettle();

      final listView = find.byType(ListView).first;
      final editorScrollable = find.descendant(
        of: listView,
        matching: find.byType(Scrollable),
      ).first;
      final translationsHeading =
          find.text('Website translations / वेबसाइट अनुवाद');
      await tester.scrollUntilVisible(
        translationsHeading,
        260,
        scrollable: editorScrollable,
      );
      await tester.pumpAndSettle();

      final editorScrollableFinder = find
          .ancestor(
            of: translationsHeading,
            matching: find.byType(Scrollable),
          )
          .first;
      Future<void> reveal(Finder finder) async {
        final scrollable =
            tester.state<ScrollableState>(editorScrollableFinder);
        final position = scrollable.position;
        final target = (position.pixels + tester.getRect(finder).top - 180)
            .clamp(0.0, position.maxScrollExtent)
            .toDouble();
        position.jumpTo(target);
        await tester.pumpAndSettle();
      }

      final localeDropdown = find.byType(DropdownButtonFormField<String>);
      expect(localeDropdown, findsOneWidget);
      await tester.tap(localeDropdown);
      await tester.pumpAndSettle();
      expect(
        find.byWidgetPredicate(
          (widget) => widget is DropdownMenuItem<String> && widget.value == 'gu',
        ),
        findsNothing,
      );
      await tester.tap(find.text('मराठी').last);
      await tester.pumpAndSettle();

      await tester.enterText(
        find.byKey(const ValueKey('localized.mr.hero.title')),
        'मराठी मंदिर शीर्षक',
      );

      final eventCardKey =
          const PageStorageKey<String>('localized.mr.events.event-1');
      await reveal(find.byKey(eventCardKey));
      await tester.tap(find.byKey(eventCardKey));
      await tester.pumpAndSettle();

      final eventTitleKey =
          const ValueKey<String>('localized.mr.events.title.event-1');
      await reveal(find.byKey(eventTitleKey));
      await tester.enterText(
        find.byKey(eventTitleKey),
        'मराठी कार्यक्रम शीर्षक',
      );

      await tester.tap(find.text('Save & Publish Website'));
      await tester.pumpAndSettle();

      expect(repository.published, isNotNull);
      final localized = repository.published!['localizedContent']
          as Map<String, dynamic>;
      final marathi = localized['mr'] as Map<String, dynamic>;
      expect(
        (marathi['hero'] as Map<String, dynamic>)['title'],
        'मराठी मंदिर शीर्षक',
      );
      expect(
        ((localized['hi'] as Map<String, dynamic>)['hero']
            as Map<String, dynamic>)['title'],
        'Existing Hindi title',
      );
      expect(
        ((localized['en'] as Map<String, dynamic>)['hero']
            as Map<String, dynamic>)['title'],
        'Existing English title',
      );
      final eventOverrides = (marathi['events']
          as Map<String, dynamic>)['items'] as Map<String, dynamic>;
      expect(
        (eventOverrides['event-1'] as Map<String, dynamic>)['title'],
        'मराठी कार्यक्रम शीर्षक',
      );

      // Localized editing must not overwrite the tenant's base-language data.
      expect(
        (repository.published!['hero'] as Map<String, dynamic>)['title'],
        'Base hero title',
      );
      final baseEvents =
          (repository.published!['events'] as Map<String, dynamic>)['items']
              as List<dynamic>;
      expect(
        (baseEvents.single as Map<String, dynamic>)['title'],
        'Base event',
      );
      expect(tester.takeException(), isNull);
    },
  );
}
