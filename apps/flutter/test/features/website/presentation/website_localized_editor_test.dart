import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jain_community_platform/core/api/api_client.dart';
import 'package:jain_community_platform/features/website/data/website_repository.dart';
import 'package:jain_community_platform/features/website/presentation/localized_website_content_editor.dart';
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
  test('updates event translations by stable ID and preserves other locales', () {
    final original = <String, dynamic>{
      'hi': {
        'events': {
          'items': {
            'event-1': {'title': 'Hindi title'},
          },
        },
      },
      'mr': {
        'events': {
          'items': {
            'event-1': {'title': 'Old Marathi title'},
            'event-2': {'title': 'Second event'},
          },
        },
      },
    };

    final updated = updateLocalizedWebsiteContent(
      content: original,
      locale: 'mr',
      section: 'events',
      field: 'title',
      value: 'Updated Marathi title',
      itemKey: 'event-2',
    );

    final marathiItems = ((updated['mr'] as Map<String, dynamic>)['events']
        as Map<String, dynamic>)['items'] as Map<String, dynamic>;
    expect(
      (marathiItems['event-2'] as Map<String, dynamic>)['title'],
      'Updated Marathi title',
    );
    expect(
      (marathiItems['event-1'] as Map<String, dynamic>)['title'],
      'Old Marathi title',
    );
    final hindiItems = ((updated['hi'] as Map<String, dynamic>)['events']
        as Map<String, dynamic>)['items'] as Map<String, dynamic>;
    expect(
      (hindiItems['event-1'] as Map<String, dynamic>)['title'],
      'Hindi title',
    );

    // The helper returns a copy and does not mutate the repository payload.
    expect(
      ((((original['mr'] as Map<String, dynamic>)['events']
          as Map<String, dynamic>)['items'] as Map<String, dynamic>)['event-2']
          as Map<String, dynamic>)['title'],
      'Second event',
    );
  });

  test('updates team translations by stable member ID without changing other members', () {
    final original = <String, dynamic>{
      'mr': {
        'team': {
          'title': 'जुनी टीम',
          'items': {
            'member-1': {'name': 'जुने नाव', 'role': 'न्यासी'},
            'member-2': {'name': 'दुसरे नाव', 'role': 'समन्वयक'},
          },
        },
      },
      'hi': {
        'team': {'items': {'member-1': {'name': 'हिन्दी नाम'}}},
      },
    };

    final updated = updateLocalizedWebsiteContent(
      content: original,
      locale: 'mr',
      section: 'team',
      field: 'name',
      value: 'नया नाम',
      itemKey: 'member-1',
    );

    final mrTeam = (updated['mr'] as Map<String, dynamic>)['team']
        as Map<String, dynamic>;
    final mrItems = mrTeam['items'] as Map<String, dynamic>;
    expect((mrItems['member-1'] as Map<String, dynamic>)['name'], 'नया नाम');
    expect((mrItems['member-2'] as Map<String, dynamic>)['name'], 'दुसरे नाव');
    final originalMrTeam = (original['mr'] as Map<String, dynamic>)['team']
        as Map<String, dynamic>;
    final originalMrItems = originalMrTeam['items'] as Map<String, dynamic>;
    expect((originalMrItems['member-1'] as Map<String, dynamic>)['name'], 'जुने नाव');

    final hindiTeam = (updated['hi'] as Map<String, dynamic>)['team']
        as Map<String, dynamic>;
    final hindiItems = hindiTeam['items'] as Map<String, dynamic>;
    expect((hindiItems['member-1'] as Map<String, dynamic>)['name'], 'हिन्दी नाम');
  });

  testWidgets(
    'publishes localized hero content for an enabled locale without changing base copy',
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

      // Localized editing must not overwrite the tenant's base-language data.
      expect(
        (repository.published!['hero'] as Map<String, dynamic>)['title'],
        'Base hero title',
      );

      final readinessHeading = find.text('Website content readiness');
      await tester.scrollUntilVisible(
        readinessHeading,
        260,
        scrollable: editorScrollable,
      );
      await tester.pumpAndSettle();
      expect(readinessHeading, findsOneWidget);
      await tester.tap(readinessHeading);
      await tester.pumpAndSettle();
      expect(find.textContaining('field presence only'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets(
    'uses the public Hindi-only fallback when no tenant languages are configured',
    (tester) async {
      final site = <String, dynamic>{
        'tenantId': 'tenant-1',
        'header': {'languages': <String>[]},
        'hero': {'title': 'Example temple'},
        'theme': <String, dynamic>{},
        'about': <String, dynamic>{},
        'contact': <String, dynamic>{},
        'templeDirectory': <String, dynamic>{},
        'events': <String, dynamic>{'items': <dynamic>[]},
        'gallery': <String, dynamic>{'items': <dynamic>[]},
        'seva': <String, dynamic>{'items': <dynamic>[]},
        'footer': <String, dynamic>{},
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

      final localeDropdown = find.byType(DropdownButtonFormField<String>);
      expect(localeDropdown, findsOneWidget);
      await tester.tap(localeDropdown);
      await tester.pumpAndSettle();

      expect(
        find.byWidgetPredicate(
          (widget) => widget is DropdownMenuItem<String> && widget.value == 'hi',
        ),
        findsWidgets,
      );
      for (final disabledLocale in ['mr', 'en', 'gu']) {
        expect(
          find.byWidgetPredicate(
            (widget) =>
                widget is DropdownMenuItem<String> &&
                widget.value == disabledLocale,
          ),
          findsNothing,
        );
      }
      expect(tester.takeException(), isNull);
    },
  );

}
