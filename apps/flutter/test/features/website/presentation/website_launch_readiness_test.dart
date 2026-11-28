import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jain_community_platform/features/website/presentation/website_launch_readiness.dart';

void main() {
  group('analyzeWebsiteReadiness', () {
    test('distinguishes configured fields from content that needs human review', () {
      final report = analyzeWebsiteReadiness({
        'header': {
          'languages': ['हिन्दी', 'English'],
        },
        'hero': {
          'title': 'श्री 1008 आदिनाथ जिनालय',
          'imageUrl': 'https://media.example.test/temple.jpg',
        },
        'about': {
          'title': 'मंदिर परिचय',
          'body': 'Administrator-reviewed temple introduction.',
        },
        'quickInfo': [
          {'type': 'timings', 'title': 'दर्शन समय', 'value': 'Confirmed by temple'},
        ],
        'templeDirectory': {'enabled': true},
        'events': {
          'enabled': true,
          'items': [
            {'id': 'event-1', 'title': 'Annual event'},
          ],
        },
        'gallery': {
          'enabled': true,
          'items': [
            {
              'id': 'photo-1',
              'imageUrl': 'https://media.example.test/gallery.jpg',
              'alt': 'Temple entrance',
            },
          ],
        },
        'seva': {
          'enabled': true,
          'items': [
            {'id': 'seva-1', 'label': 'Volunteer service'},
          ],
        },
        'team': {
          'enabled': true,
          'items': [
            {
              'id': 'member-1',
              'name': 'Public trustee',
              'role': 'Temple trustee',
              'imageUrl': 'https://media.example.test/member.jpg',
              'imageAlt': 'Portrait of public trustee',
            },
          ],
        },
        'contact': {
          'address': 'Temple road',
          'phone': '+911234567890',
          'mapUrl': 'https://maps.example.test/temple',
        },
      });

      WebsiteReadinessItem item(String title) =>
          report.items.singleWhere((entry) => entry.title == title);

      expect(report.missingCount, 0);
      expect(item('Temple name').status, WebsiteReadinessStatus.configured);
      expect(item('Hindi language').status, WebsiteReadinessStatus.configured);
      expect(item('Temple introduction').status, WebsiteReadinessStatus.review);
      expect(item('Public temple team').status, WebsiteReadinessStatus.review);
      expect(item('Darshan timings').status, WebsiteReadinessStatus.review);
      expect(item('Hero photograph').status, WebsiteReadinessStatus.review);
      expect(
        item('Gallery alternative text').status,
        WebsiteReadinessStatus.configured,
      );
      expect(report.reviewCount, greaterThan(0));
    });

    test('flags missing launch fields without inventing tenant content', () {
      final report = analyzeWebsiteReadiness({
        'header': {'languages': ['English']},
        'hero': {'title': '  '},
        'about': {'title': '', 'body': ''},
        'quickInfo': <dynamic>[],
        'templeDirectory': {'enabled': false},
        'events': {'enabled': true, 'items': <dynamic>[]},
        'gallery': {'enabled': true, 'items': <dynamic>[]},
        'seva': {'enabled': true, 'items': <dynamic>[]},
        'team': {'enabled': true, 'items': <dynamic>[]},
        'contact': <String, dynamic>{},
      });

      WebsiteReadinessItem item(String title) =>
          report.items.singleWhere((entry) => entry.title == title);

      expect(item('Temple name').status, WebsiteReadinessStatus.missing);
      expect(item('Darshan timings').status, WebsiteReadinessStatus.missing);
      expect(item('Public contact').status, WebsiteReadinessStatus.missing);
      expect(item('Public temple team').status, WebsiteReadinessStatus.missing);
      expect(item('Hindi language').status, WebsiteReadinessStatus.missing);
      expect(item('Temple directory').status, WebsiteReadinessStatus.review);
      expect(report.missingCount, greaterThan(0));
    });

    test('uses gallery title fallback and requires complete public content', () {
      final report = analyzeWebsiteReadiness({
        'header': {'languages': ['हिंदी']},
        'quickInfo': [
          {'type': 'timings', 'title': '', 'value': ''},
        ],
        'events': {
          'enabled': true,
          'items': [
            {'title': 'Missing stable ID'},
          ],
        },
        'gallery': {
          'enabled': true,
          'items': [
            {
              'id': 'photo-1',
              'imageUrl': 'https://media.example.test/temple.jpg',
              'title': 'Temple courtyard',
            },
          ],
        },
        'seva': {
          'enabled': true,
          'items': [
            {'label': 'Missing stable ID'},
          ],
        },
      });

      WebsiteReadinessItem item(String title) =>
          report.items.singleWhere((entry) => entry.title == title);

      expect(item('Darshan timings').status, WebsiteReadinessStatus.missing);
      expect(item('Hindi language').status, WebsiteReadinessStatus.configured);
      expect(item('Events').status, WebsiteReadinessStatus.missing);
      expect(
        item('Gallery alternative text').status,
        WebsiteReadinessStatus.configured,
      );
      expect(item('Seva opportunities').status, WebsiteReadinessStatus.missing);
    });

    test('requires public team profiles to have names, roles and accessible image text', () {
      final report = analyzeWebsiteReadiness({
        'team': {
          'enabled': true,
          'items': [
            {'id': 'member-1', 'name': 'Trustee', 'role': 'Trustee'},
            {
              'id': 'member-2',
              'name': 'Coordinator',
              'role': 'Coordinator',
              'imageUrl': 'https://media.example.test/member.jpg',
            },
          ],
        },
      });
      final team = report.items.singleWhere((entry) => entry.title == 'Public temple team');
      expect(team.status, WebsiteReadinessStatus.missing);
      expect(team.detail, contains('2 public profile(s) configured'));
      expect(team.detail, contains('1 profile image(s) need alternative text'));
      expect(team.detail, isNot(contains('Trustee')));
    });

    test('rejects credentialed, backslash and control-character HTTPS URLs', () {
      const invalidUrls = <String>[
        'https://user:password@media.example.test/hero.jpg',
        r'https:\media.example.test\hero.jpg',
        'https://media.example.test/hero\u0000.jpg',
      ];

      for (final invalidUrl in invalidUrls) {
        final report = analyzeWebsiteReadiness({
          'hero': {'title': 'Temple', 'imageUrl': invalidUrl},
          'gallery': {
            'enabled': true,
            'items': [
              {'id': 'photo-1', 'imageUrl': invalidUrl, 'alt': 'Temple entrance'},
            ],
          },
          'contact': {
            'address': 'Temple road',
            'phone': '+911234567890',
            'mapUrl': invalidUrl,
          },
        });

        WebsiteReadinessItem item(String title) =>
            report.items.singleWhere((entry) => entry.title == title);

        expect(item('Hero photograph').status, WebsiteReadinessStatus.missing);
        expect(item('Gallery').status, WebsiteReadinessStatus.missing);
        expect(item('Map link').status, WebsiteReadinessStatus.missing);
      }
    });

    test('requires renderable public contact fields without exposing their values', () {
      final report = analyzeWebsiteReadiness({
        'contact': {
          'address': 'Temple road',
          'phone': 'call 1234567890',
          'whatsapp': '12345678abc',
          'email': 'not-an-email',
          'mapUrl': 'https://user:password@maps.example.test/temple',
        },
      });

      final contact = report.items.singleWhere((entry) => entry.title == 'Public contact');
      final map = report.items.singleWhere((entry) => entry.title == 'Map link');

      expect(contact.status, WebsiteReadinessStatus.missing);
      expect(contact.detail, contains('phone, whatsapp, email'));
      expect(contact.detail, isNot(contains('1234567890')));
      expect(contact.detail, isNot(contains('not-an-email')));
      expect(map.status, WebsiteReadinessStatus.missing);
    });

    test('accepts formatted public contact values supported by the website', () {
      final report = analyzeWebsiteReadiness({
        'contact': {
          'address': 'Temple road',
          'phone': '+91 (98765) 43210',
          'whatsapp': '+91-98765-43210',
          'email': 'temple@example.test',
        },
      });

      final contact = report.items.singleWhere((entry) => entry.title == 'Public contact');
      expect(contact.status, WebsiteReadinessStatus.review);
      expect(contact.detail, contains('3 valid contact method(s)'));
    });

    test('flags non-string contact values without showing their contents', () {
      final report = analyzeWebsiteReadiness({
        'contact': {
          'address': 12345,
          'phone': 9876543210,
          'whatsapp': {'number': '9876543210'},
          'email': ['temple@example.test'],
          'mapUrl': 12345,
        },
      });

      final contact = report.items.singleWhere((entry) => entry.title == 'Public contact');
      final map = report.items.singleWhere((entry) => entry.title == 'Map link');

      expect(contact.status, WebsiteReadinessStatus.missing);
      expect(contact.detail, contains('address, phone, whatsapp, email'));
      expect(contact.detail, isNot(contains('12345')));
      expect(contact.detail, isNot(contains('9876543210')));
      expect(map.status, WebsiteReadinessStatus.missing);
    });

    test('does not treat non-HTTPS media and map URLs as configured', () {
      final report = analyzeWebsiteReadiness({
        'hero': {'title': 'Temple', 'imageUrl': 'http://images.example.test/hero.jpg'},
        'gallery': {
          'enabled': true,
          'items': [
            {'imageUrl': 'javascript:alert(1)', 'alt': 'Not a valid photo'},
          ],
        },
        'contact': {
          'address': 'Temple road',
          'phone': '+911234567890',
          'mapUrl': 'javascript:alert(1)',
        },
      });

      WebsiteReadinessItem item(String title) =>
          report.items.singleWhere((entry) => entry.title == title);

      expect(item('Hero photograph').status, WebsiteReadinessStatus.missing);
      expect(item('Map link').status, WebsiteReadinessStatus.missing);
      expect(item('Gallery').status, WebsiteReadinessStatus.missing);
    });
  });

  testWidgets('shows configuration-only disclaimer and does not reveal contact values', (tester) async {
    await tester.pumpWidget(MaterialApp(
      home: Scaffold(
        body: ListView(
          children: [
            WebsiteLaunchReadinessSection(
              config: {
                'hero': {'title': 'Temple'},
                'contact': {
                  'address': 'Private address value',
                  'phone': '+919876543210',
                },
              },
            ),
          ],
        ),
      ),
    ));
    await tester.pumpAndSettle();

    expect(find.text('Website content readiness'), findsOneWidget);
    await tester.tap(find.text('Website content readiness'));
    await tester.pumpAndSettle();
    expect(find.textContaining('field presence only'), findsOneWidget);
    expect(find.textContaining('+919876543210'), findsNothing);
    expect(find.textContaining('Private address value'), findsNothing);
    expect(find.text('Incomplete'), findsWidgets);
  });
}
